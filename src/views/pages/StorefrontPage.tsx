import { useState } from "react";
import CopperRateIndicator from "../components/CopperRateIndicator";
import Modal from "../components/Modal";
import ProductCard from "../components/ProductCard";
import ToxicityIndicator from "../components/ToxicityIndicator";

export default function StorefrontPage() {
    const [detailsOpen, setDetailsOpen] = useState(false);

    return (
        <>
            <h1>Storefront</h1>
            <CopperRateIndicator rate={12} />
            <ToxicityIndicator level={2} />
            <ProductCard
                name="Copper ingot"
                priceLabel="12 cuivre"
                onOpen={() => setDetailsOpen(true)}
            />
            <Modal title="Copper ingot" open={detailsOpen} onClose={() => setDetailsOpen(false)}>
                <p>12 cuivre</p>
            </Modal>
        </>
    );
}
