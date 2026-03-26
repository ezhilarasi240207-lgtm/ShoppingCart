-- Create Database
CREATE DATABASE IF NOT EXISTS shopping_cart_db;
USE shopping_cart_db;

-- Table 1: Customers
CREATE TABLE customers (
    customer_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    created_date DATE DEFAULT CURRENT_DATE
);

-- Table 2: Products
CREATE TABLE products (
    product_id INT PRIMARY KEY AUTO_INCREMENT,
    product_name VARCHAR(200) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    stock_quantity INT DEFAULT 0,
    category VARCHAR(50)
);

-- Table 3: Cart
CREATE TABLE cart (
    cart_id INT PRIMARY KEY AUTO_INCREMENT,
    customer_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    added_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- Table 4: Orders
CREATE TABLE orders (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    customer_id INT NOT NULL,
    order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'Pending',
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
);

-- Sample Data
INSERT INTO customers (name, email, phone) VALUES
('John Doe', 'john@email.com', '9876543210'),
('Jane Smith', 'jane@email.com', '9876543211'),
('Mike Johnson', 'mike@email.com', '9876543212'),
('Sarah Williams', 'sarah@email.com', '9876543213'),
('David Brown', 'david@email.com', '9876543214');

INSERT INTO products (product_name, price, description, stock_quantity, category) VALUES
('Gaming Laptop', 65000.00, 'High performance gaming laptop', 10, 'Electronics'),
('Wireless Mouse', 899.00, 'Ergonomic wireless mouse', 50, 'Accessories'),
('Mechanical Keyboard', 2500.00, 'RGB mechanical keyboard', 30, 'Accessories'),
('27" Monitor', 18000.00, '4K Ultra HD Monitor', 15, 'Electronics'),
('Noise Headphones', 3500.00, 'Active noise cancellation', 25, 'Audio'),
('Smart Watch', 5000.00, 'Fitness smart watch', 20, 'Wearables'),
('USB-C Hub', 1200.00, '7-in-1 multiport adapter', 40, 'Accessories'),
('External SSD', 8000.00, '1TB portable SSD', 12, 'Storage');

INSERT INTO cart (customer_id, product_id, quantity) VALUES
(1, 1, 1),
(1, 2, 2),
(2, 3, 1),
(3, 4, 1),
(3, 5, 1);

INSERT INTO orders (customer_id, total_amount, status) VALUES
(1, 66600.00, 'Completed'),
(2, 2500.00, 'Pending'),
(3, 21500.00, 'Processing');