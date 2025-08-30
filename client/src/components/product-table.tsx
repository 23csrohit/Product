import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Edit, History, Trash2, Check, X } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";
import type { Product } from "@shared/schema";

interface ProductTableProps {
  searchQuery: string;
  selectedCategory: string;
  onShowHistory: (productId: string) => void;
}

interface EditingProduct {
  id: string;
  data: Partial<Product>;
}

export default function ProductTable({
  searchQuery,
  selectedCategory,
  onShowHistory,
}: ProductTableProps) {
  const [editingProduct, setEditingProduct] = useState<EditingProduct | null>(null);
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const debouncedSearch = useDebounce(searchQuery, 300);

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/products", { search: debouncedSearch, category: selectedCategory, page }],
    queryFn: () => api.getProducts({ 
      search: debouncedSearch || undefined, 
      category: selectedCategory === "all" ? undefined : selectedCategory, 
      page,
      limit: 10 
    }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Product> }) =>
      api.updateProduct(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setEditingProduct(null);
      toast({
        title: "Success",
        description: "Product updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update product",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "Success",
        description: "Product deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete product",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (product: Product) => {
    setEditingProduct({
      id: product.id,
      data: { ...product },
    });
  };

  const handleSave = () => {
    if (!editingProduct) return;
    
    updateMutation.mutate({
      id: editingProduct.id,
      updates: editingProduct.data,
    });
  };

  const handleCancel = () => {
    setEditingProduct(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleFieldChange = (field: keyof Product, value: any) => {
    if (!editingProduct) return;
    
    setEditingProduct({
      ...editingProduct,
      data: {
        ...editingProduct.data,
        [field]: field === 'stock' ? parseInt(value) || 0 : value,
      },
    });
  };

  const getStockStatus = (stock: number) => {
    return stock > 0 ? "In Stock" : "Out of Stock";
  };

  const getStockBadgeVariant = (stock: number) => {
    return stock > 0 ? "default" : "destructive";
  };

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-600">
            Failed to load products. Please try again.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Products Inventory</CardTitle>
        <p className="text-sm text-muted-foreground">
          Manage your product inventory and stock levels
        </p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><div className="w-12 h-12 bg-muted rounded-lg animate-pulse" /></TableCell>
                    <TableCell><div className="w-24 h-4 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="w-16 h-4 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="w-20 h-4 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="w-16 h-4 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="w-12 h-4 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="w-20 h-6 bg-muted rounded animate-pulse" /></TableCell>
                    <TableCell><div className="w-24 h-8 bg-muted rounded animate-pulse" /></TableCell>
                  </TableRow>
                ))
              ) : data?.products?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No products found. Try adjusting your search criteria.
                  </TableCell>
                </TableRow>
              ) : (
                data?.products?.map((product: Product) => {
                  const isEditing = editingProduct?.id === product.id;
                  
                  return (
                    <TableRow 
                      key={product.id}
                      className={isEditing ? "bg-yellow-50 dark:bg-yellow-950/20" : ""}
                      data-testid={`row-product-${product.id}`}
                    >
                      <TableCell>
                        {product.image && (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-12 h-12 rounded-lg object-cover"
                            data-testid={`img-product-${product.id}`}
                          />
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {isEditing ? (
                          <Input
                            value={editingProduct.data.name || ""}
                            onChange={(e) => handleFieldChange("name", e.target.value)}
                            className="w-full"
                            data-testid={`input-name-${product.id}`}
                          />
                        ) : (
                          <span className="font-medium" data-testid={`text-name-${product.id}`}>
                            {product.name}
                          </span>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {isEditing ? (
                          <Select
                            value={editingProduct.data.unit || ""}
                            onValueChange={(value) => handleFieldChange("unit", value)}
                          >
                            <SelectTrigger data-testid={`select-unit-${product.id}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Piece">Piece</SelectItem>
                              <SelectItem value="Kg">Kg</SelectItem>
                              <SelectItem value="Liter">Liter</SelectItem>
                              <SelectItem value="Meter">Meter</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <span data-testid={`text-unit-${product.id}`}>{product.unit}</span>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {isEditing ? (
                          <Select
                            value={editingProduct.data.category || ""}
                            onValueChange={(value) => handleFieldChange("category", value)}
                          >
                            <SelectTrigger data-testid={`select-category-${product.id}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Electronics">Electronics</SelectItem>
                              <SelectItem value="Clothing">Clothing</SelectItem>
                              <SelectItem value="Books">Books</SelectItem>
                              <SelectItem value="Home">Home & Garden</SelectItem>
                              <SelectItem value="Sports">Sports</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <span data-testid={`text-category-${product.id}`}>{product.category}</span>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {isEditing ? (
                          <Input
                            value={editingProduct.data.brand || ""}
                            onChange={(e) => handleFieldChange("brand", e.target.value)}
                            className="w-full"
                            data-testid={`input-brand-${product.id}`}
                          />
                        ) : (
                          <span data-testid={`text-brand-${product.id}`}>{product.brand}</span>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        {isEditing ? (
                          <Input
                            type="number"
                            min="0"
                            value={editingProduct.data.stock || 0}
                            onChange={(e) => handleFieldChange("stock", e.target.value)}
                            className="w-full"
                            data-testid={`input-stock-${product.id}`}
                          />
                        ) : (
                          <span className="font-medium" data-testid={`text-stock-${product.id}`}>
                            {product.stock}
                          </span>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        <Badge 
                          variant={getStockBadgeVariant(isEditing ? (editingProduct.data.stock || 0) : product.stock)}
                          data-testid={`badge-status-${product.id}`}
                        >
                          {getStockStatus(isEditing ? (editingProduct.data.stock || 0) : product.stock)}
                        </Badge>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {isEditing ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleSave}
                                disabled={updateMutation.isPending}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                data-testid={`button-save-${product.id}`}
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleCancel}
                                className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                                data-testid={`button-cancel-${product.id}`}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(product)}
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                data-testid={`button-edit-${product.id}`}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onShowHistory(product.id)}
                                className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                                data-testid={`button-history-${product.id}`}
                              >
                                <History className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(product.id)}
                                disabled={deleteMutation.isPending}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                data-testid={`button-delete-${product.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <div className="text-sm text-muted-foreground">
              Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, data.total)} of {data.total} results
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                data-testid="button-previous-page"
              >
                Previous
              </Button>
              {Array.from({ length: Math.min(5, data.totalPages) }, (_, i) => {
                const pageNum = i + 1;
                return (
                  <Button
                    key={pageNum}
                    variant={page === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => setPage(pageNum)}
                    data-testid={`button-page-${pageNum}`}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                disabled={page === data.totalPages}
                data-testid="button-next-page"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
