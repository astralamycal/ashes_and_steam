type CopperRateIndicatorProps = {
    rate: number;
};

export default function CopperRateIndicator({ rate }: CopperRateIndicatorProps) {
    return <p>Copper rate: {rate}</p>;
}
