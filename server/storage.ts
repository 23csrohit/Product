import { type User, type InsertUser, type Product, type InsertProduct, type UpdateProduct, type InventoryHistory, type InsertInventoryHistory } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Product methods
  getProducts(options?: { search?: string; category?: string; offset?: number; limit?: number }): Promise<{ products: Product[]; total: number }>;
  getProduct(id: string): Promise<Product | undefined>;
  getProductByName(name: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;
  
  // Inventory history methods
  getInventoryHistory(productId: string): Promise<InventoryHistory[]>;
  createInventoryHistory(history: InsertInventoryHistory): Promise<InventoryHistory>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private products: Map<string, Product>;
  private inventoryHistory: Map<string, InventoryHistory>;

  constructor() {
    this.users = new Map();
    this.products = new Map();
    this.inventoryHistory = new Map();
    
    // Initialize with some sample products
    this.initializeSampleData();
  }

  private async initializeSampleData() {
    const sampleProducts = [
      {
        name: "iPhone 14 Pro",
        unit: "Piece",
        category: "Electronics",
        brand: "Apple",
        stock: 25,
        status: "active",
        image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80"
      },
      {
        name: "Summer Dress",
        unit: "Piece", 
        category: "Clothing",
        brand: "Zara",
        stock: 0,
        status: "active",
        image: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80"
      },
      {
        name: "JavaScript Guide",
        unit: "Piece",
        category: "Books", 
        brand: "O'Reilly",
        stock: 15,
        status: "active",
        image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80"
      }
    ];

    for (const productData of sampleProducts) {
      await this.createProduct(productData);
    }
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Product methods
  async getProducts(options: { search?: string; category?: string; offset?: number; limit?: number } = {}): Promise<{ products: Product[]; total: number }> {
    let filteredProducts = Array.from(this.products.values());
    
    if (options.search) {
      const searchLower = options.search.toLowerCase();
      filteredProducts = filteredProducts.filter(product =>
        product.name.toLowerCase().includes(searchLower)
      );
    }
    
    if (options.category) {
      filteredProducts = filteredProducts.filter(product =>
        product.category.toLowerCase() === options.category!.toLowerCase()
      );
    }
    
    const total = filteredProducts.length;
    const offset = options.offset || 0;
    const limit = options.limit || 50;
    
    const products = filteredProducts.slice(offset, offset + limit);
    
    return { products, total };
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async getProductByName(name: string): Promise<Product | undefined> {
    return Array.from(this.products.values()).find(
      (product) => product.name.toLowerCase() === name.toLowerCase()
    );
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const now = new Date();
    const product: Product = {
      ...productData,
      id,
      image: productData.image || null,
      brand: productData.brand || null,
      stock: productData.stock || 0,
      status: productData.status || "active",
      createdAt: now,
      updatedAt: now,
    };
    this.products.set(id, product);
    
    // Create initial inventory history entry
    await this.createInventoryHistory({
      productId: id,
      oldQuantity: 0,
      newQuantity: productData.stock || 0,
      changeType: "initial",
      user: "System"
    });
    
    return product;
  }

  async updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product | undefined> {
    const existingProduct = this.products.get(id);
    if (!existingProduct) {
      return undefined;
    }

    const oldStock = existingProduct.stock;
    const newStock = updates.stock !== undefined ? updates.stock : oldStock;
    
    const updatedProduct: Product = {
      ...existingProduct,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.products.set(id, updatedProduct);
    
    // Create inventory history entry if stock changed
    if (oldStock !== newStock) {
      await this.createInventoryHistory({
        productId: id,
        oldQuantity: oldStock,
        newQuantity: newStock,
        changeType: newStock > oldStock ? "increase" : "decrease",
        user: "User" // In a real app, this would come from authentication
      });
    }
    
    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  // Inventory history methods
  async getInventoryHistory(productId: string): Promise<InventoryHistory[]> {
    return Array.from(this.inventoryHistory.values())
      .filter(history => history.productId === productId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async createInventoryHistory(historyData: InsertInventoryHistory): Promise<InventoryHistory> {
    const id = randomUUID();
    const history: InventoryHistory = {
      ...historyData,
      id,
      createdAt: new Date(),
    };
    this.inventoryHistory.set(id, history);
    return history;
  }
}

export const storage = new MemStorage();
