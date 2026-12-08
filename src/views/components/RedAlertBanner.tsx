export default function RedAlertBanner({ alert, level }: { alert: boolean; level: number }) {
    if (!alert) return null;

    return (
        <p className="alert-banner" role="alert">
            ALERTE ROUGE – taux de soufre à {level} % : restez à l'abri.
        </p>
    );
}
