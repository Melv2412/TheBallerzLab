"""
Django settings for basket_tournament project.
"""

import sys
from datetime import timedelta
from pathlib import Path

import dj_database_url
from corsheaders.defaults import default_headers
from decouple import Csv, config
from django.core.exceptions import ImproperlyConfigured

# Toute la configuration de prod passe par des variables d'environnement (voir .env.example).
# Sans variable définie, on obtient la configuration de développement local.

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent


EN_TEST = 'test' in sys.argv

# Désactivé par défaut : en local, mettre DJANGO_DEBUG=True dans .env
DEBUG = config('DJANGO_DEBUG', default=False, cast=bool)

# Signe aussi les jetons JWT : une clé connue permettrait de se faire passer pour n'importe qui
SECRET_KEY = config('DJANGO_SECRET_KEY', default='')
if not SECRET_KEY:
    if not (DEBUG or EN_TEST):
        raise ImproperlyConfigured(
            "DJANGO_SECRET_KEY doit être définie hors du mode DEBUG "
            "(en local : DJANGO_DEBUG=True dans .env)."
        )
    SECRET_KEY = 'django-insecure-cle-de-developpement-local-uniquement'

ALLOWED_HOSTS = config('DJANGO_ALLOWED_HOSTS', default='localhost,127.0.0.1', cast=Csv())

# Nécessaire pour l'admin Django en HTTPS (ex. https://thelab-api.vercel.app)
CSRF_TRUSTED_ORIGINS = config('CSRF_TRUSTED_ORIGINS', default='', cast=Csv())

# Derrière le proxy HTTPS de l'hébergeur
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

if not DEBUG and not EN_TEST:
    # Prod : HTTPS obligatoire et cookies jamais envoyés en clair
    SECURE_SSL_REDIRECT = config('SECURE_SSL_REDIRECT', default=True, cast=bool)
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = config('SECURE_HSTS_SECONDS', default=3600, cast=int)


# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    'tournois',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    # ETag + 304 sur les GET (après CORS : la réponse 304 garde les en-têtes CORS)
    'django.middleware.http.ConditionalGetMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    # Trace les modifications faites en mode support (après la réponse)
    'tournois.support.TraceSupportMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    # Efface du stockage les images notées pendant la requête
    'tournois.images.NettoyageImagesMiddleware',
]

ROOT_URLCONF = 'basket_tournament.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],  # templates/admin : thème de l'admin aux couleurs de l'app
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'basket_tournament.wsgi.application'


# Database
# https://docs.djangoproject.com/en/4.2/ref/settings/#databases

DATABASE_URL = config('DATABASE_URL', default='')

if DATABASE_URL:
    # Prod : PostgreSQL (Supabase). Avec le pooler en mode transaction (port 6543),
    # les connexions ne doivent pas être gardées ouvertes ni utiliser de curseurs serveur.
    DATABASES = {
        'default': dj_database_url.parse(
            DATABASE_URL,
            conn_max_age=config('DB_CONN_MAX_AGE', default=0, cast=int),
            ssl_require=config('DB_SSL_REQUIRE', default=True, cast=bool),
        )
    }
    DATABASES['default']['DISABLE_SERVER_SIDE_CURSORS'] = True
else:
    # Local : SQLite
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }


# Hachage des mots de passe : Argon2 (plus sûr et bien plus rapide que PBKDF2).
# PBKDF2 reste listé pour vérifier les anciens mots de passe, convertis en Argon2 à la connexion.
PASSWORD_HASHERS = [
    'django.contrib.auth.hashers.Argon2PasswordHasher',
    'django.contrib.auth.hashers.PBKDF2PasswordHasher',
    'django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher',
]

if EN_TEST:
    # Tests : hachage rapide (non sécurisé, uniquement pour la base de test jetable)
    PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']


# Password validation
# https://docs.djangoproject.com/en/4.2/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization
# https://docs.djangoproject.com/en/4.2/topics/i18n/

LANGUAGE_CODE = 'fr-fr'

TIME_ZONE = 'Europe/Paris'  # heures saisies sans fuseau (formulaires) = heure française ; la base reste en UTC

USE_I18N = True

USE_TZ = True


# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/4.2/howto/static-files/

STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

STORAGES = {
    # Local : logos et photos dans /media
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage'},
}

STORAGE_BUCKET = config('STORAGE_BUCKET', default='')

if STORAGE_BUCKET:
    from botocore.config import Config

    # Prod : Supabase Storage via son API compatible S3 (bucket public)
    STORAGES['default'] = {
        'BACKEND': 'storages.backends.s3.S3Storage',
        'OPTIONS': {
            'bucket_name': STORAGE_BUCKET,
            'endpoint_url': config('STORAGE_S3_ENDPOINT'),        # https://<projet>.supabase.co/storage/v1/s3
            'region_name': config('STORAGE_S3_REGION'),           # ex. eu-west-3
            'access_key': config('STORAGE_S3_ACCESS_KEY_ID'),
            'secret_key': config('STORAGE_S3_SECRET_ACCESS_KEY'),
            # Délais courts : un stockage qui ne répond pas ne doit pas consommer les 30 s de Vercel
            'client_config': Config(
                s3={'addressing_style': 'path'}, connect_timeout=5, read_timeout=20, retries={'max_attempts': 2},
            ),
            # URLs publiques directes (sans signature) : <projet>.supabase.co/storage/v1/object/public/<bucket>
            'custom_domain': config('STORAGE_PUBLIC_DOMAIN'),
            'querystring_auth': False,
            'file_overwrite': False,
        },
    }

# Default primary key field type
# https://docs.djangoproject.com/en/4.2/ref/settings/#default-auto-field

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Taille maximale des images envoyées (logos, photos)
TAILLE_MAX_IMAGE_MO = config('TAILLE_MAX_IMAGE_MO', default=2, cast=int)

# Limites par organisateur (le staff n'est pas limité) — voir tournois/organisateurs.py
LIMITE_TOURNOIS_ACTIFS = config('LIMITE_TOURNOIS_ACTIFS', default=3, cast=int)
LIMITE_EQUIPES_PAR_TOURNOI = config('LIMITE_EQUIPES_PAR_TOURNOI', default=32, cast=int)
LIMITE_JOUEURS_PAR_EQUIPE = config('LIMITE_JOUEURS_PAR_EQUIPE', default=25, cast=int)

# Secret envoyé par le cron Vercel : sans lui, la tâche quotidienne ne fait que réveiller la base
CRON_SECRET = config('CRON_SECRET', default='')

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        # JWT, plus le mode support des superusers (en-tête X-Mode-Support, voir tournois/support.py)
        'tournois.support.AuthentificationAvecSupport',
    ),
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    # Les listes renvoient des pages (voir tournois/pagination.py) plutôt que toute la base
    'DEFAULT_PAGINATION_CLASS': 'tournois.pagination.Pagination',
    # Limite les tentatives de connexion et les inscriptions (par adresse IP)
    'DEFAULT_THROTTLE_RATES': {
        'connexion': config('THROTTLE_CONNEXION', default='10/min'),
        'inscription': config('THROTTLE_INSCRIPTION', default='20/hour'),
        # Recherche de fiche athlète par email (par compte) : évite de tester des emails en masse
        'recherche_athlete': config('THROTTLE_RECHERCHE_ATHLETE', default='60/hour'),
        'invitation': config('THROTTLE_INVITATION', default='30/hour'),
    },
}

SIMPLE_JWT = {
    # Jeton d'accès court : un jeton volé ne sert pas longtemps (le frontend le renouvelle seul)
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    # Chaque rafraîchissement donne un nouveau refresh token et révoque l'ancien
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# CORS
CORS_ALLOWED_ORIGINS = config(
    'CORS_ALLOWED_ORIGINS',
    default='http://localhost:3000,http://127.0.0.1:3000',
    cast=Csv(),
)

CORS_ALLOW_CREDENTIALS = True

# En-tête du mode support (superusers), en plus des en-têtes autorisés par défaut
CORS_ALLOW_HEADERS = (*default_headers, 'x-mode-support')


