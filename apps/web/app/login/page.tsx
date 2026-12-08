import LocalLoginForm from "../../components/auth/LocalLoginForm";
import styles from "./login.module.css";

export default function LoginPage() {
  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <div className={styles.brand}>
          <span className={styles.instituteMark} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M4 20V7.5L12 3l8 4.5V20H4Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
              <path
                d="M8 20v-5h8v5M8 9h.01M12 9h.01M16 9h.01M8 12h.01M12 12h.01M16 12h.01"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </span>
          <span className={styles.brandText}>
            <strong>Bright Future</strong>
            <small>Coaching Center</small>
          </span>
        </div>
        <div className={styles.securityBadge}>
          <span aria-hidden="true" />
          SECURE PORTAL
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="login-welcome">
          <p className={styles.heroEyebrow}>
            <span aria-hidden="true" />
            ONE INSTITUTE · THREE WORKSPACES
          </p>
          <h1 id="login-welcome">
            Welcome back.
            <br />
            <span>Your workspace awaits.</span>
          </h1>
          <p className={styles.heroCopy}>
            A focused space for the people who make learning happen. Sign in
            with your account and continue where you left off.
          </p>
          <div className={styles.roleList} aria-label="Available portals">
            <div className={styles.roleItem}>
              <span className={styles.roleNumber}>01</span>
              <span>Administration</span>
              <span className={styles.roleArrow} aria-hidden="true">↗</span>
            </div>
            <div className={styles.roleItem}>
              <span className={styles.roleNumber}>02</span>
              <span>Teaching</span>
              <span className={styles.roleArrow} aria-hidden="true">↗</span>
            </div>
            <div className={styles.roleItem}>
              <span className={styles.roleNumber}>03</span>
              <span>Student learning</span>
              <span className={styles.roleArrow} aria-hidden="true">↗</span>
            </div>
          </div>
          <div className={styles.verifiedNote}>
            <span className={styles.verifiedIcon} aria-hidden="true">✓</span>
            <span>Portal access is verified against your account role.</span>
          </div>
        </section>

        <section className={styles.loginPanel} aria-label="Sign in">
          <LocalLoginForm />
        </section>
      </main>

      <footer className={styles.pageFooter}>
        <span>Bright Future Coaching Center</span>
        <span>Secure access for your institute community</span>
      </footer>
    </div>
  );
}
