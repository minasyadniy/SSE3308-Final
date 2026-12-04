import AuthForm from "../components/AuthForm";

export default function Login({ onRegister, onForgot }) {
  return (
    <AuthForm
      onSwitch={onRegister}
      onForgot={onForgot}
    />
  );
}