import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api';
import { useAuth } from '../AuthContext';
import { CarteAuth, Champ, LienAuth } from './auth/CarteAuth';
import { useModeAuth } from './auth/useModeAuth';
import { AGE_MINIMUM } from './legal/legal';

const SOUS_TITRES = {
  orga: 'Créer et gérer tes tournois',
  joueur: 'Rejoindre ton équipe et suivre tes stats',
};

function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    ageMinimum: false,
    accepteConditions: false,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const auth = useModeAuth('register');
  const changer = (champ) => (e) => setFormData({ ...formData, [champ]: e.target.value });
  const cocher = (champ) => (e) => setFormData({ ...formData, [champ]: e.target.checked });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      await register({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        type: auth.mode, // 'orga' : demande de validation organisateur
        age_minimum: formData.ageMinimum,
        accepte_conditions: formData.accepteConditions,
      });
      // Connexion directe, puis retour à l'invitation si on en vient
      await login({ username: formData.username, password: formData.password });
      navigate(auth.suite || '/');
    } catch (err) {
      // Afficher le premier message renvoyé par le serveur (pseudo pris, mot de passe trop faible…)
      const erreurs = err.response?.data;
      const message = erreurs && Object.values(erreurs).flat()[0];
      setError(typeof message === 'string' ? message : 'Erreur lors de l’inscription.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <CarteAuth
      auth={auth}
      titre={<>JOIN THE BALLERZ <span className="text-primary-orange">LAB</span></>}
      sousTitre={SOUS_TITRES[auth.mode]}
      erreur={error}
      bas={<>Déjà un compte ? <LienAuth to={auth.lien('login')}>Se connecter</LienAuth></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Champ
          theme={auth.theme}
          label="Pseudo"
          type="text"
          autoComplete="username"
          value={formData.username}
          onChange={changer('username')}
          placeholder="Ton pseudo"
          required
        />
        <Champ
          theme={auth.theme}
          label="Email"
          type="email"
          autoComplete="email"
          value={formData.email}
          onChange={changer('email')}
          placeholder="ton@email.com"
          required
        />
        <Champ
          theme={auth.theme}
          label="Mot de passe"
          motDePasse
          autoComplete="new-password"
          value={formData.password}
          onChange={changer('password')}
          placeholder="••••••••"
          required
        />
        <div>
          <Champ
            theme={auth.theme}
            label="Confirmer le mot de passe"
            motDePasse
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={changer('confirmPassword')}
            placeholder="••••••••"
            required
          />
        </div>
        <div className={`space-y-3 pb-4 text-xs font-bold ${auth.theme.sousTitre}`}>
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" required checked={formData.ageMinimum} onChange={cocher('ageMinimum')} className="mt-0.5 w-4 h-4 accent-primary-orange shrink-0" />
            <span>J'ai au moins {AGE_MINIMUM} ans</span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" required checked={formData.accepteConditions} onChange={cocher('accepteConditions')} className="mt-0.5 w-4 h-4 accent-primary-orange shrink-0" />
            <span>
              J'accepte les{' '}
              <Link to="/cgu" target="_blank" className="text-primary-orange hover:underline">conditions d'utilisation</Link>
              {' '}et la{' '}
              <Link to="/confidentialite" target="_blank" className="text-primary-orange hover:underline">politique de confidentialité</Link>
            </span>
          </label>
        </div>
        <button type="submit" disabled={loading} className="w-full btn-basketball py-4 text-sm tracking-widest">
          {loading ? 'INSCRIPTION...' : 'CRÉER MON COMPTE'}
        </button>
      </form>
    </CarteAuth>
  );
}

export default Register;
