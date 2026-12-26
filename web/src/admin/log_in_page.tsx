import {
  FormTextField,
  ScreenCard,
  SixDigitCodeField,
  SubmitForm,
  readField,
} from "mre-core/ui";

import { logIn } from "./admin_api";


type LogInPageProps = {
  needsCode: boolean;
  onLoggedIn: () => void;
};

export function LogInPage({ needsCode, onLoggedIn }: LogInPageProps) {
  async function submit(fields: FormData) {
    await logIn(readField(fields, "password"), readField(fields, "code"));
    onLoggedIn();
  }

  return (
    <ScreenCard title={`Log in to ${location.host}`}>
      <SubmitForm submitLabel="Log in" onSubmit={submit}>
        <FormTextField
          autoComplete="current-password"
          label="Password"
          name="password"
          type="password"
        />
        {needsCode ? <SixDigitCodeField label="Authenticator code" /> : null}
      </SubmitForm>
    </ScreenCard>
  );
}
