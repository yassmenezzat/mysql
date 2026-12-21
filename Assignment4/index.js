// Part 3: Node.js + Express + MySQL
const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
app.use(express.json());

const DB_NAME = "retail_store";

// write your MySQL password in the 2 places below (password: "")
let pool;

// 1) 
async function setupDatabase() {
  const conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
  });
  await conn.query(`CREATE DATABASE IF NOT EXISTS ${DB_NAME}`);
  await conn.end();

  pool = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "",
    database: DB_NAME,
    connectionLimit: 10,
    dateStrings: true, // show dates like 2025-05-20
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS Suppliers (
      SupplierID INT AUTO_INCREMENT PRIMARY KEY,
      SupplierName TEXT,
      ContactNumber TEXT
    )`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS Products (
      ProductID INT AUTO_INCREMENT PRIMARY KEY,
      ProductName TEXT,
      Price DECIMAL(10,2),
      StockQuantity INT,
      SupplierID INT,
      FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID)
    )`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS Sales (
      SaleID INT AUTO_INCREMENT PRIMARY KEY,
      ProductID INT,
      QuantitySold INT,
      SaleDate DATE,
      FOREIGN KEY (ProductID) REFERENCES Products(ProductID)
    )`);

  console.log("Database and tables are ready");
}

// 2) 
app.post("/products", async (req, res) => {
  const { ProductName, Price, StockQuantity, SupplierID } = req.body;
  const [result] = await pool.query(
    "INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)",
    [ProductName, Price, StockQuantity, SupplierID]
  );
  res.status(201).json({ message: "Product created", id: result.insertId });
});

app.get("/products", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM Products");
  res.json(rows);
});

app.get("/products/:id", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM Products WHERE ProductID = ?", [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: "Product not found" });
  res.json(rows[0]);
});

app.put("/products/:id", async (req, res) => {
  const { ProductName, Price, StockQuantity, SupplierID } = req.body;
  const [result] = await pool.query(
    "UPDATE Products SET ProductName = ?, Price = ?, StockQuantity = ?, SupplierID = ? WHERE ProductID = ?",
    [ProductName, Price, StockQuantity, SupplierID, req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Product updated" });
});

app.delete("/products/:id", async (req, res) => {
  const [result] = await pool.query("DELETE FROM Products WHERE ProductID = ?", [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Product deleted" });
});

//  3) 
app.post("/suppliers", async (req, res) => {
  const { SupplierName, ContactNumber } = req.body;
  const [result] = await pool.query(
    "INSERT INTO Suppliers (SupplierName, ContactNumber) VALUES (?, ?)",
    [SupplierName, ContactNumber]
  );
  res.status(201).json({ message: "Supplier created", id: result.insertId });
});

app.get("/suppliers", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM Suppliers");
  res.json(rows);
});

app.put("/suppliers/:id", async (req, res) => {
  const { SupplierName, ContactNumber } = req.body;
  const [result] = await pool.query(
    "UPDATE Suppliers SET SupplierName = ?, ContactNumber = ? WHERE SupplierID = ?",
    [SupplierName, ContactNumber, req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ message: "Supplier not found" });
  res.json({ message: "Supplier updated" });
});

app.delete("/suppliers/:id", async (req, res) => {
  const [result] = await pool.query("DELETE FROM Suppliers WHERE SupplierID = ?", [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ message: "Supplier not found" });
  res.json({ message: "Supplier deleted" });
});

// 4) 
app.post("/sales", async (req, res) => {
  const { ProductID, QuantitySold, SaleDate } = req.body;
  const [result] = await pool.query(
    "INSERT INTO Sales (ProductID, QuantitySold, SaleDate) VALUES (?, ?, ?)",
    [ProductID, QuantitySold, SaleDate]
  );
  res.status(201).json({ message: "Sale recorded", id: result.insertId });
});

app.get("/sales", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM Sales");
  res.json(rows);
});

app.get("/sales/product/:id", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM Sales WHERE ProductID = ?", [req.params.id]);
  res.json(rows);
});

//  5) 
app.post("/alter/add-category", async (req, res) => {
  await pool.query("ALTER TABLE Products ADD COLUMN Category TEXT");
  res.json({ message: "Category column added" });
});

app.post("/alter/remove-category", async (req, res) => {
  await pool.query("ALTER TABLE Products DROP COLUMN Category");
  res.json({ message: "Category column removed" });
});

app.post("/alter/contact-varchar", async (req, res) => {
  await pool.query("ALTER TABLE Suppliers MODIFY ContactNumber VARCHAR(15)");
  res.json({ message: "ContactNumber changed to VARCHAR(15)" });
});

app.post("/alter/productname-not-null", async (req, res) => {
  await pool.query("ALTER TABLE Products MODIFY ProductName TEXT NOT NULL");
  res.json({ message: "ProductName is now NOT NULL" });
});

// 6)
app.post("/seed", async (req, res) => {
  const [supplier] = await pool.query(
    "INSERT INTO Suppliers (SupplierName, ContactNumber) VALUES ('FreshFoods', '01001234567')"
  );
  const supplierId = supplier.insertId;

  const [milk] = await pool.query(
    "INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES ('Milk', 15.00, 50, ?)",
    [supplierId]
  );
  await pool.query(
    "INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES ('Bread', 10.00, 30, ?), ('Eggs', 20.00, 40, ?)",
    [supplierId, supplierId]
  );

  await pool.query(
    "INSERT INTO Sales (ProductID, QuantitySold, SaleDate) VALUES (?, 2, '2025-05-20')",
    [milk.insertId]
  );
  res.status(201).json({ message: "Data inserted" });
});

//  7) 
app.patch("/tasks/update-bread-price", async (req, res) => {
  await pool.query("UPDATE Products SET Price = 25.00 WHERE ProductName = 'Bread'");
  res.json({ message: "Bread price updated to 25.00" });
});

//  8)
app.delete("/tasks/delete-eggs", async (req, res) => {
  await pool.query("DELETE FROM Products WHERE ProductName = 'Eggs'");
  res.json({ message: "Eggs deleted" });
});


// 9) 
app.get("/reports/total-sold", async (req, res) => {
  const [rows] = await pool.query(`
    SELECT p.ProductName, SUM(s.QuantitySold) AS TotalSold
    FROM Sales s JOIN Products p ON s.ProductID = p.ProductID
    GROUP BY p.ProductID, p.ProductName`);
  res.json(rows);
});

// 10) 
app.get("/reports/highest-stock", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM Products ORDER BY StockQuantity DESC LIMIT 1");
  res.json(rows[0] || {});
});

// 11) 
app.get("/reports/suppliers-f", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM Suppliers WHERE SupplierName LIKE 'F%'");
  res.json(rows);
});

// 12) 
app.get("/reports/never-sold", async (req, res) => {
  const [rows] = await pool.query(`
    SELECT p.* FROM Products p
    LEFT JOIN Sales s ON p.ProductID = s.ProductID
    WHERE s.SaleID IS NULL`);
  res.json(rows);
});

// 13) 
app.get("/reports/sales-details", async (req, res) => {
  const [rows] = await pool.query(`
    SELECT p.ProductName, s.QuantitySold, s.SaleDate
    FROM Sales s JOIN Products p ON s.ProductID = p.ProductID`);
  res.json(rows);
});

// start the server
async function start() {
  await setupDatabase();
  app.listen(3000, () => console.log("Server running on port 3000"));
}
start();
