type ProductCardProps = {
    name: string;
    priceLabel: string;
    onOpen: () => void;
};

export default function ProductCard({ name, priceLabel, onOpen }: ProductCardProps) {
    return (
        <article>
            <h2>{name}</h2>
            <p>{priceLabel}</p>
            <button type="button" onClick={onOpen}>
                Details
            </button>
        </article>
    );
}
