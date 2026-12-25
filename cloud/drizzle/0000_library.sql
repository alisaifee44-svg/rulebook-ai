CREATE TABLE policy_documents (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  payload TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 1 AND 800000),
  PRIMARY KEY(owner, id)
);
