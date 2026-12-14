"""Every API error comes back in one shape: {"error": {code, message, fields}}."""
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None
    data = response.data
    fields = {}
    message = "Something went wrong."
    if isinstance(data, dict):
        if "detail" in data:
            message = str(data["detail"])
        else:
            fields = {k: [str(e) for e in (v if isinstance(v, list) else [v])] for k, v in data.items()}
            first = next(iter(fields.values()), [message])
            message = first[0] if first else message
    elif isinstance(data, list) and data:
        message = str(data[0])
    code = getattr(exc, "default_code", "error")
    response.data = {"error": {"code": code, "message": message, "fields": fields}}
    return response
