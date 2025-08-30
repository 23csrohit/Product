import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProductSchema, updateProductSchema } from "@shared/schema";
import multer from "multer";
import { parse } from "csv-parse";
import { stringify } from "csv-stringify";
import { z } from "zod";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Get all products with search and filter
  app.get("/api/products", async (req, res) => {
    try {
      const search = req.query.search as string;
      const category = req.query.category as string;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      const result = await storage.getProducts({ 
        search, 
        category, 
        offset, 
        limit 
      });

      res.json({
        products: result.products,
        total: result.total,
        page,
        totalPages: Math.ceil(result.total / limit)
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // Search products by name
  app.get("/api/products/search", async (req, res) => {
    try {
      const name = req.query.name as string;
      if (!name) {
        return res.json({ products: [], total: 0 });
      }

      const result = await storage.getProducts({ search: name });
      res.json({
        products: result.products,
        total: result.total
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to search products" });
    }
  });

  // Get single product
  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Create new product
  app.post("/api/products", async (req, res) => {
    try {
      const validatedData = insertProductSchema.parse(req.body);
      
      // Check for duplicate name
      const existing = await storage.getProductByName(validatedData.name);
      if (existing) {
        return res.status(400).json({ message: "Product with this name already exists" });
      }

      const product = await storage.createProduct(validatedData);
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  // Update product
  app.put("/api/products/:id", async (req, res) => {
    try {
      const validatedData = updateProductSchema.parse({ ...req.body, id: req.params.id });
      
      // Check for duplicate name if name is being updated
      if (validatedData.name) {
        const existing = await storage.getProductByName(validatedData.name);
        if (existing && existing.id !== req.params.id) {
          return res.status(400).json({ message: "Product with this name already exists" });
        }
      }

      const { id, ...updateData } = validatedData;
      const product = await storage.updateProduct(req.params.id, updateData);
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      res.json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  // Delete product
  app.delete("/api/products/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteProduct(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // Import products from CSV
  app.post("/api/products/import", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvData = req.file.buffer.toString();
      const records: any[] = [];
      
      return new Promise((resolve) => {
        parse(csvData, {
          columns: true,
          skip_empty_lines: true,
          trim: true
        }, async (err, data) => {
          if (err) {
            return res.status(400).json({ message: "Invalid CSV format" });
          }

          let added = 0;
          let skipped = 0;
          const duplicates: any[] = [];

          for (const record of data) {
            try {
              // Validate and clean the record
              const recordObj = record as any;
              const productData = {
                name: recordObj.name?.trim(),
                unit: recordObj.unit?.trim() || "Piece",
                category: recordObj.category?.trim(),
                brand: recordObj.brand?.trim(),
                stock: parseInt(recordObj.stock) || 0,
                status: recordObj.status?.trim() || "active",
                image: recordObj.image?.trim()
              };

              // Check for required fields
              if (!productData.name || !productData.category) {
                skipped++;
                continue;
              }

              // Check for duplicates
              const existing = await storage.getProductByName(productData.name);
              if (existing) {
                duplicates.push({ ...productData, existingId: existing.id });
                skipped++;
                continue;
              }

              await storage.createProduct(productData);
              added++;
            } catch (error) {
              skipped++;
            }
          }

          res.json({
            message: `Import completed: ${added} products added, ${skipped} skipped`,
            added,
            skipped,
            duplicates
          });
        });
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to import products" });
    }
  });

  // Export products to CSV
  app.get("/api/products/export", async (req, res) => {
    try {
      const result = await storage.getProducts();
      const products = result.products;

      const csvData = await new Promise<string>((resolve, reject) => {
        stringify(products, {
          header: true,
          columns: ["name", "unit", "category", "brand", "stock", "status", "image"]
        }, (err, output) => {
          if (err) reject(err);
          else resolve(output);
        });
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="products-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvData);
    } catch (error) {
      res.status(500).json({ message: "Failed to export products" });
    }
  });

  // Get inventory history for a product
  app.get("/api/products/:id/history", async (req, res) => {
    try {
      const history = await storage.getInventoryHistory(req.params.id);
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory history" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
