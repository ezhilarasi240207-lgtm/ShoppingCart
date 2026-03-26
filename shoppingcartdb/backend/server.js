const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Database connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'shopping_cart_db'
});

db.connect((err) => {
    if (err) {
        console.error('❌ Database connection failed:', err);
        return;
    }
    console.log('✅ Connected to shopping_cart_db');
});

// ============ CUSTOMERS API ============

// Get all customers
app.get('/api/customers', (req, res) => {
    db.query('SELECT * FROM customers ORDER BY customer_id DESC', (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, data: results });
    });
});

// Add new customer
app.post('/api/customers', (req, res) => {
    const { name, email, phone } = req.body;
    db.query('INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)',
        [name, email, phone],
        (err, result) => {
            if (err) return res.status(500).json({ success: false, error: err });
            res.json({ success: true, message: 'Customer added', id: result.insertId });
        }
    );
});

// Delete customer
app.delete('/api/customers/:id', (req, res) => {
    db.query('DELETE FROM customers WHERE customer_id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, message: 'Customer deleted' });
    });
});

// ============ PRODUCTS API ============

// Get all products
app.get('/api/products', (req, res) => {
    db.query('SELECT * FROM products ORDER BY product_id DESC', (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, data: results });
    });
});

// Add new product
app.post('/api/products', (req, res) => {
    const { product_name, price, description, stock_quantity, category } = req.body;
    db.query('INSERT INTO products (product_name, price, description, stock_quantity, category) VALUES (?, ?, ?, ?, ?)',
        [product_name, price, description, stock_quantity, category],
        (err, result) => {
            if (err) return res.status(500).json({ success: false, error: err });
            res.json({ success: true, message: 'Product added', id: result.insertId });
        }
    );
});

// Delete product
app.delete('/api/products/:id', (req, res) => {
    db.query('DELETE FROM products WHERE product_id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, message: 'Product deleted' });
    });
});

// Update product stock
app.put('/api/products/:id', (req, res) => {
    const { stock_quantity } = req.body;
    db.query('UPDATE products SET stock_quantity = ? WHERE product_id = ?',
        [stock_quantity, req.params.id],
        (err) => {
            if (err) return res.status(500).json({ success: false, error: err });
            res.json({ success: true, message: 'Stock updated' });
        }
    );
});

// ============ CART API ============

// Get cart for a customer
app.get('/api/cart/:customerId', (req, res) => {
    const query = `
        SELECT c.cart_id, c.quantity, 
               p.product_id, p.product_name, p.price, p.category,
               (c.quantity * p.price) as subtotal
        FROM cart c
        JOIN products p ON c.product_id = p.product_id
        WHERE c.customer_id = ?
        ORDER BY c.added_date DESC
    `;
    db.query(query, [req.params.customerId], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });
        
        let total = results.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);
        res.json({ success: true, data: results, total: total });
    });
});

// Add to cart
app.post('/api/cart/add', (req, res) => {
    const { customer_id, product_id, quantity } = req.body;
    
    db.query('SELECT * FROM cart WHERE customer_id = ? AND product_id = ?',
        [customer_id, product_id],
        (err, results) => {
            if (err) return res.status(500).json({ success: false, error: err });
            
            if (results.length > 0) {
                db.query('UPDATE cart SET quantity = quantity + ? WHERE customer_id = ? AND product_id = ?',
                    [quantity, customer_id, product_id],
                    (err) => {
                        if (err) return res.status(500).json({ success: false, error: err });
                        res.json({ success: true, message: 'Cart updated' });
                    }
                );
            } else {
                db.query('INSERT INTO cart (customer_id, product_id, quantity) VALUES (?, ?, ?)',
                    [customer_id, product_id, quantity],
                    (err) => {
                        if (err) return res.status(500).json({ success: false, error: err });
                        res.json({ success: true, message: 'Added to cart' });
                    }
                );
            }
        }
    );
});

// Remove from cart
app.delete('/api/cart/remove/:cartId', (req, res) => {
    db.query('DELETE FROM cart WHERE cart_id = ?', [req.params.cartId], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, message: 'Item removed from cart' });
    });
});

// Clear cart
app.delete('/api/cart/clear/:customerId', (req, res) => {
    db.query('DELETE FROM cart WHERE customer_id = ?', [req.params.customerId], (err) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, message: 'Cart cleared' });
    });
});

// ============ ORDERS API ============

// Get all orders
app.get('/api/orders', (req, res) => {
    const query = `
        SELECT o.*, c.name as customer_name 
        FROM orders o
        JOIN customers c ON o.customer_id = c.customer_id
        ORDER BY o.order_date DESC
    `;
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, data: results });
    });
});

// Create order from cart
app.post('/api/orders/create/:customerId', (req, res) => {
    const customerId = req.params.customerId;
    
    db.query(`
        SELECT SUM(p.price * c.quantity) as total
        FROM cart c
        JOIN products p ON c.product_id = p.product_id
        WHERE c.customer_id = ?
    `, [customerId], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });
        
        const total = results[0].total;
        if (!total || total === 0) {
            return res.json({ success: false, message: 'Cart is empty' });
        }
        
        db.query('INSERT INTO orders (customer_id, total_amount, status) VALUES (?, ?, ?)',
            [customerId, total, 'Pending'],
            (err, result) => {
                if (err) return res.status(500).json({ success: false, error: err });
                
                db.query('DELETE FROM cart WHERE customer_id = ?', [customerId], (err) => {
                    if (err) return res.status(500).json({ success: false, error: err });
                    res.json({ success: true, message: 'Order created', order_id: result.insertId, total: total });
                });
            }
        );
    });
});

// Update order status
app.put('/api/orders/:id', (req, res) => {
    const { status } = req.body;
    db.query('UPDATE orders SET status = ? WHERE order_id = ?',
        [status, req.params.id],
        (err) => {
            if (err) return res.status(500).json({ success: false, error: err });
            res.json({ success: true, message: 'Order status updated' });
        }
    );
});

// ============ DASHBOARD STATS ============

app.get('/api/dashboard/stats', (req, res) => {
    const queries = {
        totalCustomers: 'SELECT COUNT(*) as count FROM customers',
        totalProducts: 'SELECT COUNT(*) as count FROM products',
        totalOrders: 'SELECT COUNT(*) as count FROM orders',
        totalRevenue: 'SELECT SUM(total_amount) as total FROM orders WHERE status = "Completed"',
        pendingOrders: 'SELECT COUNT(*) as count FROM orders WHERE status = "Pending"'
    };
    
    let results = {};
    let completed = 0;
    
    for (let key in queries) {
        db.query(queries[key], (err, result) => {
            if (err) return;
            results[key] = result[0];
            completed++;
            
            if (completed === Object.keys(queries).length) {
                res.json({ success: true, data: results });
            }
        });
    }
});

app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Dashboard API: http://localhost:${PORT}/api/dashboard/stats`);
    console.log(`👥 Customers API: http://localhost:${PORT}/api/customers`);
    console.log(`📦 Products API: http://localhost:${PORT}/api/products\n`);
});