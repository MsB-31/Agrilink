from rest_framework.pagination import PageNumberPagination


class StandardPagination(PageNumberPagination):
    """Pagination légère (écoconception) : 8 éléments par page par défaut."""
    page_size = 8
    page_size_query_param = "page_size"
    max_page_size = 50
