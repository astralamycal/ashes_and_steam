type ToxicityIndicatorProps = {
    level: number;
};

export default function ToxicityIndicator({ level }: ToxicityIndicatorProps) {
    return <p>Toxicity: {level}</p>;
}
