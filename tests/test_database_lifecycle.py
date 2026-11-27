from unittest.mock import Mock
import pytest

from app import create_app, get_db_session

def test_database_session_is_created_lazily():
    app = create_app("testing")
    factory = Mock()

    app.extensions["jade_cairo_session_factory"] = factory

    try:
        with app.test_request_context("/"):
            assert factory.call_count == 0
    finally:
        app.extensions["jade_cairo_engine"].dispose()


def test_database_session_is_reused_within_request():
    app = create_app("testing")
    session = Mock()
    factory = Mock(return_value=session)

    app.extensions["jade_cairo_session_factory"] = factory

    try:
        with app.test_request_context("/"):
            first = get_db_session()
            second = get_db_session()

            assert first is session
            assert second is session
            assert factory.call_count == 1
    finally:
        app.extensions["jade_cairo_engine"].dispose()


def test_database_session_is_closed_after_request():
    app = create_app("testing")
    session = Mock()
    factory = Mock(return_value=session)

    app.extensions["jade_cairo_session_factory"] = factory

    try:
        with app.test_request_context("/"):
            current_session = get_db_session()
            assert current_session is session
            session.close.assert_not_called()

        session.close.assert_called_once_with()
    finally:
        app.extensions["jade_cairo_engine"].dispose()
def test_database_session_is_closed_after_exception():
    app = create_app("testing")
    session = Mock()
    factory = Mock(return_value=session)

    app.extensions["jade_cairo_session_factory"] = factory

    try:
        with pytest.raises(RuntimeError):
            with app.test_request_context("/"):
                get_db_session()
                raise RuntimeError("Request failed")

        session.close.assert_called_once_with()
    finally:
        app.extensions["jade_cairo_engine"].dispose()
