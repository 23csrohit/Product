import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Package, Upload, Download } from "lucide-react";
import ProductTable from "@/components/product-table";
import SearchFilters from "@/components/search-filters";
import InventorySidebar from "@/components/inventory-sidebar";
import AddProductModal from "@/components/add-product-modal";
import ImportModal from "@/components/import-modal";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    try {
      const blob = await api.exportProducts();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `products-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Success",
        description: "Products exported successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to export products",
        variant: "destructive",
      });
    }
  };

  const handleShowHistory = (productId: string) => {
    setSelectedProductId(productId);
    setShowSidebar(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-foreground">
                <Package className="inline-block text-primary mr-2" size={24} />
                Inventory Manager
              </h1>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowImportModal(true)}
                data-testid="button-import"
              >
                <Upload className="w-4 h-4 mr-2" />
                Import CSV
              </Button>
              <Button
                variant="outline"
                onClick={handleExport}
                data-testid="button-export"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SearchFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          onAddProduct={() => setShowAddModal(true)}
        />

        <ProductTable
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          onShowHistory={handleShowHistory}
        />
      </main>

      {/* Modals and Sidebar */}
      <InventorySidebar
        productId={selectedProductId}
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
      />

      <AddProductModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
      />

      <ImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
      />
    </div>
  );
}
