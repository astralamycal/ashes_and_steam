import Steps from "../ui/Steps.tsx";

export default function CheckoutSteps({ current }: { current: 2 | 4 }) {
    return (
        <Steps
            name="checkout"
            label="Étapes de la commande"
            steps={["Panier", "Paiement", "Confirmation"]}
            current={current}
            hideState
        />
    );
}
