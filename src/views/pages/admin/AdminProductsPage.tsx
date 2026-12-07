import Loaded from "../../components/Loaded.tsx";
import ProductTable from "../../components/ProductTable.tsx";
import type { Product } from "../../shopTypes.ts";
import { useApi } from "../../useApi.ts";

export default function AdminProductsPage() {
    const products = useApi<Product[]>("/products");

    return (
        <section>
            <h1>Articles</h1>
            <p>Catalogue du comptoir : prix, stock, vues. Modifier ou supprimer un article.</p>
            <Loaded state={products}>
                {(list) => <ProductTable products={list} canDelete onChanged={products.retry} />}
            </Loaded>
        </section>
    );
}
