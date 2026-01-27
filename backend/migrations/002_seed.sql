INSERT INTO users (name, email)
VALUES
	('Ajay Mithra', 'ajaymithra2004g@gmail.com'),
	('Pavan', 'charypavan685@gmail.com'),
	('Test User', 'test@example.com')
ON CONFLICT (email) DO NOTHING;
 
