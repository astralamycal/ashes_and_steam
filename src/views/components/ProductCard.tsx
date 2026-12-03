import Button from "./Button";
import Card from "./Card";

type ProductCardProps = {
    name: string;
    priceLabel: string;
    onOpen: () => void;
};

export default function ProductCard({ name, priceLabel, onOpen }: ProductCardProps) {
    return (
        <Card title={name} actions={<Button onClick={onOpen}>Details</Button>}>
            <p>{priceLabel}</p>
        </Card>
    );
}
