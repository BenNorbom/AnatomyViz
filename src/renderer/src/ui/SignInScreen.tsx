// The first thing anyone who isn't signed in sees: sign in, or create a free account.
// The app opens once an account is signed in (App.tsx); signing out brings this screen back.
import icon from '../assets/icon.png'
import { AccountCard } from './AccountCard'

export function SignInScreen() {
  return (
    <div className="welcome" data-testid="sign-in-screen">
      <div className="welcome-inner">
        <div className="welcome-brand">
          <img src={icon} alt="" />
          <div>
            <h1>Prosect</h1>
            <p className="muted">Learn human anatomy on a 3D body.</p>
          </div>
        </div>
        <AccountCard welcome />
        <p className="small muted" style={{ margin: 0, textAlign: 'center' }}>
          Guided lessons, quizzes and labelling for bones, muscles, organs, vessels and nerves.
        </p>
      </div>
    </div>
  )
}
