"""Logo-free printable QR PNG generator and Transformer Room diagram generator."""
from __future__ import annotations

import hashlib
import struct
import zlib

FONT_5X7 = {
    " ": (0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00),
    "-": (0x00, 0x00, 0x00, 0x1F, 0x00, 0x00, 0x00),
    "_": (0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1F),
    ":": (0x00, 0x04, 0x04, 0x00, 0x04, 0x04, 0x00),
    "/": (0x01, 0x02, 0x04, 0x04, 0x08, 0x10, 0x00),
    "(": (0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02),
    ")": (0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08),
    ".": (0x00, 0x00, 0x00, 0x00, 0x00, 0x0C, 0x0C),
    "0": (0x0E, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0E),
    "1": (0x04, 0x0C, 0x04, 0x04, 0x04, 0x04, 0x0E),
    "2": (0x0E, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1F),
    "3": (0x1F, 0x02, 0x04, 0x06, 0x01, 0x11, 0x0E),
    "4": (0x02, 0x06, 0x0A, 0x12, 0x1F, 0x02, 0x02),
    "5": (0x1F, 0x10, 0x1E, 0x01, 0x01, 0x11, 0x0E),
    "6": (0x06, 0x08, 0x10, 0x1E, 0x11, 0x11, 0x0E),
    "7": (0x1F, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08),
    "8": (0x0E, 0x11, 0x11, 0x0E, 0x11, 0x11, 0x0E),
    "9": (0x0E, 0x11, 0x11, 0x0F, 0x01, 0x02, 0x0C),
    "A": (0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11),
    "B": (0x1E, 0x11, 0x11, 0x1E, 0x11, 0x11, 0x1E),
    "C": (0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E),
    "D": (0x1C, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1C),
    "E": (0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F),
    "F": (0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x10),
    "G": (0x0E, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0F),
    "H": (0x11, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11),
    "I": (0x0E, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0E),
    "J": (0x07, 0x02, 0x02, 0x02, 0x12, 0x12, 0x0C),
    "K": (0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11),
    "L": (0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1F),
    "M": (0x11, 0x1B, 0x15, 0x15, 0x11, 0x11, 0x11),
    "N": (0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11),
    "O": (0x0E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E),
    "P": (0x1E, 0x11, 0x11, 0x1E, 0x10, 0x10, 0x10),
    "Q": (0x0E, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0D),
    "R": (0x1E, 0x11, 0x11, 0x1E, 0x14, 0x12, 0x11),
    "S": (0x0F, 0x10, 0x10, 0x0E, 0x01, 0x01, 0x1E),
    "T": (0x1F, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04),
    "U": (0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E),
    "V": (0x11, 0x11, 0x11, 0x11, 0x11, 0x0A, 0x04),
    "W": (0x11, 0x11, 0x11, 0x15, 0x15, 0x1B, 0x11),
    "X": (0x11, 0x11, 0x0A, 0x04, 0x0A, 0x11, 0x11),
    "Y": (0x11, 0x11, 0x0A, 0x04, 0x04, 0x04, 0x04),
    "Z": (0x1F, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1F),
}


def _png_chunk(tag: bytes, data: bytes) -> bytes:
    return (
        struct.pack("!I", len(data))
        + tag
        + data
        + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    )


def _encode_rgb_png(width: int, height: int, rgb_rows: list[bytearray]) -> bytes:
    raw = b"".join(b"\x00" + bytes(row) for row in rgb_rows)
    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _png_chunk(b"IHDR", ihdr)
        + _png_chunk(b"IDAT", zlib.compress(raw, 6))
        + _png_chunk(b"IEND", b"")
    )


def _draw_rect(rows: list[bytearray], x0: int, y0: int, w: int, h: int, color: tuple[int, int, int]) -> None:
    max_h = len(rows)
    max_w = len(rows[0]) // 3 if max_h else 0
    r, g, b = color
    for y in range(max(0, y0), min(max_h, y0 + h)):
        row = rows[y]
        for x in range(max(0, x0), min(max_w, x0 + w)):
            idx = x * 3
            row[idx] = r
            row[idx + 1] = g
            row[idx + 2] = b


def _draw_text_centered(
    rows: list[bytearray],
    text: str,
    y0: int,
    scale: int = 2,
    color: tuple[int, int, int] = (0, 0, 0),
) -> None:
    clean = "".join(ch if ch in FONT_5X7 else " " for ch in text.upper())[:36].strip()
    if not clean:
        return
    width = len(rows[0]) // 3
    char_w = 6 * scale
    total_w = len(clean) * char_w - scale
    start_x = max(6, (width - total_w) // 2)
    for idx_ch, ch in enumerate(clean):
        glyph = FONT_5X7.get(ch, FONT_5X7[" "])
        cx = start_x + idx_ch * char_w
        for gy, mask in enumerate(glyph):
            for gx in range(5):
                if mask & (1 << (4 - gx)):
                    _draw_rect(rows, cx + gx * scale, y0 + gy * scale, scale, scale, color)


def _gf_mul(x: int, y: int) -> int:
    r = 0
    while y:
        if y & 1:
            r ^= x
        y >>= 1
        x <<= 1
        if x & 0x100:
            x ^= 0x11D
    return r


def _rs_rem(data: list[int], degree: int) -> list[int]:
    gen = [1]
    root = 1
    for _ in range(degree):
        nxt = [0] * (len(gen) + 1)
        for i, c in enumerate(gen):
            nxt[i] ^= c
            nxt[i + 1] ^= _gf_mul(c, root)
        gen = nxt
        root = _gf_mul(root, 2)
    res = [0] * degree
    for b in data:
        factor = b ^ res.pop(0)
        res.append(0)
        for i in range(degree):
            res[i] ^= _gf_mul(gen[i + 1], factor)
    return res


# (version, total_codewords, ec_codewords_per_block, num_blocks) for ECC Level M (versions 1..6)
_QR_V_M = [
    (1, 26, 10, 1),
    (2, 44, 16, 1),
    (3, 70, 26, 1),
    (4, 100, 18, 2),
    (5, 134, 24, 2),
    (6, 172, 16, 4),
    (7, 196, 18, 4),
    (8, 242, 22, 4),
    (9, 292, 22, 5),
]
_ALIGN_POS = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46],
}
_VERSION_INFO_BITS = {
    7: 0x07C94,
    8: 0x085BC,
    9: 0x09A99,
}


def _pure_iso_qr_matrix(text: str) -> list[list[bool]]:
    raw = text.encode("utf-8")
    chosen = _QR_V_M[-1]
    for v, total_cw, ec_cw, blocks in _QR_V_M:
        data_cap = total_cw - ec_cw * blocks
        hdr_bytes = 2 if v < 10 else 3
        if len(raw) + hdr_bytes <= data_cap:
            chosen = (v, total_cw, ec_cw, blocks)
            break
    ver, total_cw, ec_cw, blocks = chosen
    data_cw_total = total_cw - ec_cw * blocks
    max_len = data_cw_total - 2
    raw = raw[:max_len]

    bits: list[int] = [0, 1, 0, 0]  # Byte mode
    for i in range(7, -1, -1):
        bits.append((len(raw) >> i) & 1)
    for b in raw:
        for i in range(7, -1, -1):
            bits.append((b >> i) & 1)
    cap_bits = data_cw_total * 8
    for _ in range(min(4, cap_bits - len(bits))):
        bits.append(0)
    while len(bits) % 8 != 0:
        bits.append(0)
    data_bytes = []
    for i in range(0, len(bits), 8):
        val = 0
        for bit in bits[i : i + 8]:
            val = (val << 1) | bit
        data_bytes.append(val)
    pads = [0xEC, 0x11]
    pi = 0
    while len(data_bytes) < data_cw_total:
        data_bytes.append(pads[pi % 2])
        pi += 1

    blk_size = data_cw_total // blocks
    d_blocks, e_blocks = [], []
    pos = 0
    for b_idx in range(blocks):
        extra = 1 if b_idx >= blocks - (data_cw_total % blocks) and (data_cw_total % blocks) else 0
        chunk = data_bytes[pos : pos + blk_size + extra]
        pos += blk_size + extra
        d_blocks.append(chunk)
        e_blocks.append(_rs_rem(chunk, ec_cw))

    final_cw: list[int] = []
    max_d = max(len(x) for x in d_blocks)
    for i in range(max_d):
        for blk in d_blocks:
            if i < len(blk):
                final_cw.append(blk[i])
    for i in range(ec_cw):
        for blk in e_blocks:
            final_cw.append(blk[i])

    size = ver * 4 + 17
    mat = [[False] * size for _ in range(size)]
    is_func = [[False] * size for _ in range(size)]

    def set_fn(x: int, y: int, dark: bool) -> None:
        if 0 <= x < size and 0 <= y < size:
            mat[y][x] = dark
            is_func[y][x] = True

    def finder(ox: int, oy: int) -> None:
        for dy in range(-1, 8):
            for dx in range(-1, 8):
                xx, yy = ox + dx, oy + dy
                if 0 <= xx < size and 0 <= yy < size:
                    dark = (
                        0 <= dx <= 6
                        and 0 <= dy <= 6
                        and (dx in (0, 6) or dy in (0, 6) or (2 <= dx <= 4 and 2 <= dy <= 4))
                    )
                    set_fn(xx, yy, dark)

    finder(0, 0)
    finder(size - 7, 0)
    finder(0, size - 7)

    for i in range(8, size - 8):
        set_fn(i, 6, i % 2 == 0)
        set_fn(6, i, i % 2 == 0)

    ap = _ALIGN_POS.get(ver, [])
    for ay in ap:
        for ax in ap:
            if (ax == 6 and ay == 6) or (ax == 6 and ay == size - 7) or (ax == size - 7 and ay == 6):
                continue
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    set_fn(ax + dx, ay + dy, max(abs(dx), abs(dy)) != 1)

    for i in range(9):
        if i != 6:
            set_fn(8, i, False)
            set_fn(i, 8, False)
    for i in range(8):
        set_fn(size - 1 - i, 8, False)
        set_fn(8, size - 1 - i, False)
    set_fn(8, size - 8, True)

    if ver >= 7 and ver in _VERSION_INFO_BITS:
        vbits = _VERSION_INFO_BITS[ver]
        for i in range(18):
            bit = bool((vbits >> i) & 1)
            a, b = i // 3, i % 3
            set_fn(a, size - 11 + b, bit)
            set_fn(size - 11 + b, a, bit)

    stream: list[int] = []
    for cw in final_cw:
        for i in range(7, -1, -1):
            stream.append((cw >> i) & 1)

    bit_i = 0
    up = True
    x = size - 1
    while x > 0:
        if x == 6:
            x -= 1
        ys = range(size - 1, -1, -1) if up else range(size)
        for y in ys:
            for dx in (0, -1):
                xx = x + dx
                if not is_func[y][xx]:
                    dark = bool(stream[bit_i]) if bit_i < len(stream) else False
                    bit_i += 1
                    if (y + xx) % 2 == 0:  # Mask 0
                        dark = not dark
                    mat[y][xx] = dark
        up = not up
        x -= 2

    # Format bits for ECC Level M (00), Mask 0 (000) -> 0x5412 (after XOR 0x5412 => 101010000010010)
    fmt = 0b101010000010010
    for i in range(6):
        set_fn(8, i, bool((fmt >> i) & 1))
    set_fn(8, 7, bool((fmt >> 6) & 1))
    set_fn(8, 8, bool((fmt >> 7) & 1))
    set_fn(7, 8, bool((fmt >> 8) & 1))
    for i in range(9, 15):
        set_fn(14 - i, 8, bool((fmt >> i) & 1))
    for i in range(8):
        set_fn(size - 1 - i, 8, bool((fmt >> i) & 1))
    for i in range(8, 15):
        set_fn(8, size - 15 + i, bool((fmt >> i) & 1))
    set_fn(8, size - 8, True)
    return mat


def _build_qr_matrix(qr_value: str) -> list[list[bool]]:
    val = (qr_value or "JADE-QR:PANEL").strip()
    try:
        import segno
        qr = segno.make(val, error="m")
        return [[bool(cell) for cell in row] for row in qr.matrix]
    except Exception:
        return _pure_iso_qr_matrix(val)


def generate_panel_qr_png(
    *,
    qr_value: str,
    panel_code: str,
    panel_name: str,
    department: str,
) -> bytes:
    """Generate printable logo-free PNG label with QR frame + code/name/dept below."""
    matrix = _build_qr_matrix(qr_value)
    n = len(matrix)
    quiet = 4
    scale = 8
    qr_px = (n + quiet * 2) * scale
    label_h = 78
    width = max(qr_px + 24, 320)
    height = qr_px + label_h + 24

    rows = [bytearray([255] * (width * 3)) for _ in range(height)]
    frame_x = (width - qr_px) // 2
    frame_y = 12
    _draw_rect(rows, frame_x - 2, frame_y - 2, qr_px + 4, qr_px + 4, (0, 0, 0))
    _draw_rect(rows, frame_x, frame_y, qr_px, qr_px, (255, 255, 255))

    for my, mrow in enumerate(matrix):
        for mx, is_dark in enumerate(mrow):
            if is_dark:
                px = frame_x + (mx + quiet) * scale
                py = frame_y + (my + quiet) * scale
                _draw_rect(rows, px, py, scale, scale, (0, 0, 0))

    text_y = frame_y + qr_px + 12
    _draw_text_centered(rows, panel_code, text_y, scale=2, color=(0, 0, 0))
    _draw_text_centered(rows, panel_name[:28], text_y + 22, scale=2, color=(25, 25, 25))
    _draw_text_centered(rows, f"DEPT: {department[:22]}", text_y + 44, scale=2, color=(40, 40, 40))
    return _encode_rgb_png(width, height, rows)


def generate_transformer_placeholder_png(room_number: int) -> bytes:
    """Generate clean schematic diagram PNG for Transformer Room 1..6 until custom image uploaded."""
    width, height = 640, 420
    rows = [bytearray([244, 247, 252] * width) for _ in range(height)]
    _draw_rect(rows, 0, 0, width, 64, (10, 77, 156))
    _draw_text_centered(rows, f"JADE TEXTILE CAIRO - TR ROOM {room_number}", 22, scale=3, color=(255, 255, 255))

    _draw_rect(rows, 40, 96, width - 80, 260, (255, 255, 255))
    _draw_rect(rows, 40, 96, width - 80, 4, (243, 112, 33))
    _draw_text_centered(rows, f"TRANSFORMER TR-{room_number} SINGLE LINE VIEW", 126, scale=2, color=(10, 77, 156))
    _draw_rect(rows, 220, 170, 200, 90, (230, 238, 248))
    _draw_text_centered(rows, f"MV / LV TR-{room_number}", 206, scale=2, color=(15, 35, 65))
    _draw_text_centered(rows, "380V / 220V - 3P + N + PE", 285, scale=2, color=(50, 65, 85))
    _draw_text_centered(rows, "MONITORING ONLY - NO BREAKER CONTROL", 320, scale=2, color=(200, 75, 15))
    return _encode_rgb_png(width, height, rows)
