import './Contact.css';

/** Página de contato institucional com informações da loja. */
export function Contact() {
  return (
    <div className="container contact-page">
      <h1>Fale com a gente</h1>
      <p>Tem alguma dúvida, sugestão ou quer encomendar uma peça personalizada? Adoraríamos te ouvir!</p>

      <div className="contact-page__grid">
        <div className="contact-page__card">
          <span className="contact-page__icon">💬</span>
          <h2>Chat ao vivo</h2>
          <p>Use o ícone de chat no canto da tela para falar diretamente com nosso suporte.</p>
        </div>
        <div className="contact-page__card">
          <span className="contact-page__icon">📍</span>
          <h2>Onde estamos</h2>
          <p>Campina Grande, Paraíba — Brasil</p>
        </div>
        <div className="contact-page__card">
          <span className="contact-page__icon">📧</span>
          <h2>E-mail</h2>
          <p>contato@booguru.com.br</p>
        </div>
        <div className="contact-page__card">
          <span className="contact-page__icon">📱</span>
          <h2>WhatsApp</h2>
          <p>(83) 99999-9999</p>
        </div>
      </div>
    </div>
  );
}
