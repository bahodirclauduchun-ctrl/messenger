import { useState } from 'react';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';
import { getCountry } from '../../data/countries';
import { defaultAvatar } from '../../data/users';
import { signIn, signUp } from '../../lib/auth';
import { t } from '../../locales';
import { IconButton } from '../ui/IconButton';
import { PhoneStep, type PhoneData } from './PhoneStep';
import { ProfileStep, type ProfileData } from './ProfileStep';
import { AccountStep } from './AccountStep';

type Step = 'phone' | 'profile' | 'account';
const STEPS: Step[] = ['phone', 'profile', 'account'];

/**
 * Ro'yxatdan o'tish: hudud + telefon → ism va rasm → email + parol (Supabase).
 * Email tasdiqlash talab qilinmaydi — hisob darhol ochiladi.
 */
export function AuthScreen() {
  const start = useChatStore((s) => s.start);
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [step, setStep] = useState<Step>('phone');
  const [phoneData, setPhoneData] = useState<PhoneData>({ country: 'UZ', region: '', phone: '' });
  const [profileData, setProfileData] = useState<ProfileData>({ firstName: '', lastName: '', avatar: '' });
  const index = STEPS.indexOf(step);
  const isLogin = mode === 'login';

  const title = isLogin
    ? t.auth.loginTitle
    : step === 'phone'
      ? t.auth.welcomeTitle
      : step === 'profile'
        ? t.auth.profileTitle
        : t.auth.accountTitle;
  const subtitle = isLogin
    ? t.auth.loginText
    : step === 'phone'
      ? t.auth.welcomeText
      : step === 'profile'
        ? t.auth.profileText
        : t.auth.accountText;

  const createAccount = async (email: string, password: string) => {
    const c = getCountry(phoneData.country);
    const res = await signUp(email, password, {
      firstName: profileData.firstName,
      lastName: profileData.lastName,
      avatar: profileData.avatar || defaultAvatar(profileData.firstName),
      username: '',
      bio: '',
      country: c.code,
      region: phoneData.region,
      dialCode: c.dialCode,
      phone: phoneData.phone,
    });
    if (res.error !== undefined) return res.error;
    await start(res.user, { avatar: profileData.avatar });
    return null;
  };

  const login = async (email: string, password: string) => {
    const res = await signIn(email, password);
    if (res.error !== undefined) return res.error;
    await start(res.user);
    return null;
  };

  const switchMode = () => {
    setMode(isLogin ? 'register' : 'login');
    setStep('phone');
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center overflow-y-auto bg-app px-5 py-10">
      <div className="w-full max-w-sm animate-pop-in">
        <div className="relative mb-6 flex flex-col items-center text-center">
          {!isLogin && step !== 'phone' && (
            <IconButton label={t.common.back} onClick={() => setStep(STEPS[index - 1])} className="absolute top-0 left-0">
              <ArrowLeft size={20} />
            </IconButton>
          )}
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-[28px] bg-accent text-white shadow-lg shadow-accent/30">
            <MessageCircle size={40} fill="currentColor" aria-hidden />
          </div>
          <h1 className="text-xl font-semibold text-text">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          {!isLogin && (
            <div className="mt-4 flex gap-1.5" role="img" aria-label={t.auth.step(index + 1, STEPS.length)}>
              {STEPS.map((s, i) => (
                <span
                  key={s}
                  className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-accent' : i < index ? 'w-1.5 bg-accent/60' : 'w-1.5 bg-field-hover'}`}
                />
              ))}
            </div>
          )}
        </div>

        <div key={isLogin ? 'login' : step} className="animate-fade-in">
          {isLogin ? (
            <AccountStep submitLabel={t.auth.login} onSubmit={login} />
          ) : step === 'phone' ? (
            <PhoneStep
              initial={phoneData}
              onSubmit={(d) => {
                setPhoneData(d);
                setStep('profile');
              }}
            />
          ) : step === 'profile' ? (
            <ProfileStep
              initial={profileData}
              submitLabel={t.auth.continue}
              onSubmit={(d) => {
                setProfileData(d);
                setStep('account');
              }}
            />
          ) : (
            <AccountStep submitLabel={t.auth.register} onSubmit={createAccount} newPassword />
          )}
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          {isLogin ? t.auth.noAccount : t.auth.haveAccount}{' '}
          <button
            type="button"
            onClick={switchMode}
            className="font-semibold text-accent-soft transition-colors hover:text-text focus-visible:underline focus-visible:outline-none"
          >
            {isLogin ? t.auth.register : t.auth.login}
          </button>
        </p>
      </div>
    </main>
  );
}
