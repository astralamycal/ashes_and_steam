import AddProductForm from "../../components/admin/AddProductForm.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import ProductTable from "../../components/admin/ProductTable.tsx";
import type { Product } from "../../api/shopTypes.ts";
import { useApi } from "../../hooks/useApi.ts";
import "../../assets/styles/admin-products.css";

export default function AdminProductsPage() {
    const products = useApi<Product[]>("/products");
    return (
        <section className="admin-page admin-products admin-fit">
            <h1>Articles</h1>
            <p className="admin-subtitle">Catalogue du comptoir · prix, stock et tendance</p>
            <AddProductForm onCreated={products.retry} />
            <Loaded state={products}>
                {(list) => <ProductTable products={list} canDelete onChanged={products.retry} />}
            </Loaded>
        </section>
    );
}
