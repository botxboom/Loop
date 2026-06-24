class EmbeddingService:
    _instance = None

    def __init__(self):
        self.model = None
        self.tokenizer = None

    def _lazy_init(self):
        if self.model is None:
            from sentence_transformers import SentenceTransformer

            self.model = SentenceTransformer("BAAI/bge-m3", device="cpu")

    def encode(self, text: str) -> list[float]:
        self._lazy_init()
        embedding = self.model.encode(text, normalize_embeddings=True)
        return embedding.tolist()

    def encode_dense(self, text: str) -> list[float]:
        return self.encode(text)

    def encode_sparse(self, text: str) -> dict[str, float]:
        self._lazy_init()
        output = self.model.encode(
            text,
            normalize_embeddings=True,
            output_value="token_weights",
        )
        return output if isinstance(output, dict) else {}

    def encode_queries(self, queries: list[str]) -> list[list[float]]:
        self._lazy_init()
        embeddings = self.model.encode(queries, normalize_embeddings=True)
        return [e.tolist() for e in embeddings]
