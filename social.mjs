/** What images/social.png shows: the drawing of the home page, beside the title. */
export const html = `<main style="display:grid;grid-template-columns:1fr 520px;height:630px;overflow:hidden">
	<div style="padding:56px 40px 52px 60px;display:flex;flex-direction:column;background:var(--background);color:var(--foreground)"><b style="font:var(--wordmark-weight) 40px/1 var(--wordmark-font);text-transform:var(--wordmark-case)">Gaffr</b>
		<h1 style="margin:0;font-family:var(--display-font);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);line-height:var(--display-leading);text-transform:var(--display-case);max-width:none;margin:auto 0 26px;font-size:112px;line-height:.92">Live match coverage for WordPress</h1>
		<p style="font:500 29px/1.3 var(--font-ui)">A live blog and match blocks. Free and open source.</p>
	</div><div data-put="picture"></div></main>`;

export function arrange() {
	const picture = document.querySelector( '.lead__picture' ).cloneNode();
	picture.removeAttribute( 'sizes' );
	picture.style.cssText = 'width:520px;height:630px;aspect-ratio:auto;object-fit:cover;border-radius:0';
	return { picture };
}
