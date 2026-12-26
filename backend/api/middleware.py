"""En-têtes de cache pour empêcher la mise en cache des réponses API."""


class NoStoreApiMiddleware:
    """Empêche le navigateur et les intermédiaires de persister les données API."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith("/api/"):
            response["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
            response["Pragma"] = "no-cache"
            response["Expires"] = "0"
        return response
