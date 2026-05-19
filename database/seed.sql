INSERT INTO users (username, email, password_hash)
VALUES
('testuser', 'test@example.com', 'fake_hashed_password')
ON CONFLICT (email) DO NOTHING;