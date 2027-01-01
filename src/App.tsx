import { useAccount } from './account/account-store'
import { PasswordScreen } from './screens/PasswordScreen'
import { SignInScreen } from './screens/SignInScreen'
import { TodoScreen } from './screens/TodoScreen'

export function App() {
  const { account, link } = useAccount()
  if (link) return <PasswordScreen key={link.code} link={link} />
  return account ? <TodoScreen /> : <SignInScreen />
}
