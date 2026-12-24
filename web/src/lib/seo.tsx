/** يهرّب "<" حتى لا يُغلق نصُّ إعلانٍ وسمَ السكربت */
export const jsonLd = (data: object) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
