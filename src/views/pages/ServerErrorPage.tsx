export default function ServerErrorPage() {
    return (
        <>
            <h1>Something went wrong</h1>
            <p>Error 500: this page could not be displayed.</p>
            {/* Lien natif : recharger l'application repart d'un état sain. */}
            <a href="/">Back to the storefront</a>
        </>
    );
}
