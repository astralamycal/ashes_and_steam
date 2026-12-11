import Steps from "../ui/Steps.tsx";

export default function AuthSteps({ current }: { current: 1 | 2 }) {
    return (
        <Steps
            name="auth"
            label="Étapes de connexion"
            steps={["Identifiants", "Code par e-mail"]}
            current={current}
        />
    );
}
