from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from mre_auth.errors import report_bad_input
from mre_auth.routes import router as auth_router


app = FastAPI(title="Shortener accounts")

app.exception_handler(RequestValidationError)(report_bad_input)

app.include_router(auth_router)
