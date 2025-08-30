import { useQuery } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ArrowUp, ArrowDown, Plus } from "lucide-react";
import { api } from "@/lib/api";
import { format } from "date-fns";
import type { InventoryHistory, Product } from "@shared/schema";

interface InventorySidebarProps {
  productId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function InventorySidebar({
  productId,
  isOpen,
  onClose,
}: InventorySidebarProps) {
  const { data: product } = useQuery({
    queryKey: ["/api/products", productId],
    queryFn: async () => {
      if (!productId) return null;
      const response = await fetch(`/api/products/${productId}`);
      if (!response.ok) throw new Error('Failed to fetch product');
      return response.json();
    },
    enabled: !!productId,
  });

  const { data: history, isLoading } = useQuery({
    queryKey: ["/api/products", productId, "history"],
    queryFn: () => productId ? api.getInventoryHistory(productId) : [],
    enabled: !!productId,
  });

  const getChangeIcon = (changeType: string) => {
    switch (changeType) {
      case "increase":
        return <ArrowUp className="w-4 h-4 text-blue-600" />;
      case "decrease":
        return <ArrowDown className="w-4 h-4 text-red-600" />;
      case "initial":
        return <Plus className="w-4 h-4 text-green-600" />;
      default:
        return <ArrowUp className="w-4 h-4 text-gray-600" />;
    }
  };

  const getChangeColor = (changeType: string) => {
    switch (changeType) {
      case "increase":
        return "bg-blue-100 dark:bg-blue-950";
      case "decrease":
        return "bg-red-100 dark:bg-red-950";
      case "initial":
        return "bg-green-100 dark:bg-green-950";
      default:
        return "bg-gray-100 dark:bg-gray-950";
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent 
        side="right" 
        className="w-96 sm:max-w-md"
        data-testid="sidebar-inventory-history"
      >
        <SheetHeader>
          <SheetTitle>Inventory History</SheetTitle>
        </SheetHeader>

        {product && (
          <div className="mt-6">
            <div className="mb-6">
              <h4 className="font-medium text-foreground" data-testid="text-product-name">
                {product.name}
              </h4>
              <p className="text-sm text-muted-foreground">
                Current Stock: <span className="font-medium" data-testid="text-current-stock">
                  {product.stock}
                </span>
              </p>
            </div>

            {/* History Timeline */}
            <div className="space-y-4">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-muted rounded-full animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="w-24 h-4 bg-muted rounded animate-pulse" />
                      <div className="w-32 h-3 bg-muted rounded animate-pulse" />
                      <div className="w-20 h-3 bg-muted rounded animate-pulse" />
                    </div>
                  </div>
                ))
              ) : history?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No inventory history found for this product.
                </div>
              ) : (
                history?.map((entry: InventoryHistory) => (
                  <div 
                    key={entry.id} 
                    className="flex items-start space-x-3"
                    data-testid={`history-entry-${entry.id}`}
                  >
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${getChangeColor(entry.changeType)}`}>
                      {getChangeIcon(entry.changeType)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {entry.changeType === "initial" 
                          ? "Product Added"
                          : entry.changeType === "increase"
                          ? "Stock Increased"
                          : "Stock Decreased"
                        }
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {entry.changeType === "initial" ? (
                          <>Initial stock: <span className="font-medium">{entry.newQuantity}</span></>
                        ) : (
                          <>
                            Changed from <span className="font-medium">{entry.oldQuantity}</span> to{" "}
                            <span className="font-medium">{entry.newQuantity}</span>
                          </>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {entry.createdAt && format(new Date(entry.createdAt), "MMM dd, yyyy 'at' h:mm a")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        by {entry.user}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
