import Steps from "./Steps.tsx";

export default function CheckoutSteps({ current }: { current: 2 | 4 }) {
    return (
        <Steps
            name="checkout"
            label="Order steps"
            steps={["Cart", "Payment", "Confirmation"]}
            current={current}
        />
    );
}
