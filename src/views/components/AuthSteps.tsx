import Steps from "./Steps.tsx";

export default function AuthSteps({ current }: { current: 1 | 2 }) {
    return (
        <Steps
            name="auth"
            label="Login steps"
            steps={["Credentials", "E-mail code"]}
            current={current}
        />
    );
}
