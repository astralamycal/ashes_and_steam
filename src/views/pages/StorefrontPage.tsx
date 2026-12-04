import { useState } from "react";
import CopperRateIndicator from "../components/CopperRateIndicator";
import Modal from "../components/Modal";
import ProductCard from "../components/ProductCard";
import ToxicityIndicator from "../components/ToxicityIndicator";
import { currentReading } from "../mocks/air.ts";

const currentCopperRate = 12;
const copperIngot = { name: "Copper ingot", priceLabel: "12 copper" };

export default function StorefrontPage() {
    const [detailsOpen, setDetailsOpen] = useState(false);

    return (
        <>
            <h1>Tous les articles</h1>
            <CopperRateIndicator rate={currentCopperRate} />
            <ToxicityIndicator level={currentReading.sulfur} />
            <ProductCard
                name={copperIngot.name}
                priceLabel={copperIngot.priceLabel}
                onOpen={() => setDetailsOpen(true)}
            />
            <Modal
                title={copperIngot.name}
                open={detailsOpen}
                onClose={() => setDetailsOpen(false)}
            >
                <p>{copperIngot.priceLabel}</p>
            </Modal>
        </>
    );
}
