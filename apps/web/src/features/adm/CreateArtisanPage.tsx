import { useState } from 'react';
import { ProfileForm } from './ProfileForm';
import { Page, panel, secondary } from './ui';

export default function CreateArtisanPage() {
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setMessage('Đã sao chép mật khẩu.');
    } catch {
      setMessage('Vui lòng chọn mật khẩu và sao chép thủ công.');
    }
  }
  return (
    <Page title="Tạo tài khoản hộ làm nghề">
      {password ? (
        <section className={panel + ' max-w-lg space-y-3'}>
          <h2 className="font-semibold">Đã tạo tài khoản</h2>
          <p>
            Hãy trao mật khẩu ban đầu cho chủ hộ. Mật khẩu sẽ không hiển thị lại sau khi rời trang.
          </p>
          <code className="block select-all text-xl">{password}</code>
          <button type="button" className={secondary} onClick={copy}>
            Sao chép mật khẩu
          </button>
          {message && <p role="status">{message}</p>}
        </section>
      ) : (
        <ProfileForm onCreated={setPassword} />
      )}
    </Page>
  );
}
