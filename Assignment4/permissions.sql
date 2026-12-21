-- 14) create user store_manager and give SELECT, INSERT, UPDATE on all tables
CREATE USER IF NOT EXISTS 'store_manager'@'localhost' IDENTIFIED BY 'Store@123';
GRANT SELECT, INSERT, UPDATE ON retail_store.* TO 'store_manager'@'localhost';

-- 15) remove UPDATE permission
REVOKE UPDATE ON retail_store.* FROM 'store_manager'@'localhost';

-- 16) give DELETE only on Sales table
GRANT DELETE ON retail_store.Sales TO 'store_manager'@'localhost';

FLUSH PRIVILEGES;
