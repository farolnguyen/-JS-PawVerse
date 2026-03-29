import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import pkg from 'passport-discord';
import User from '../models/User.js';
import * as authService from '../services/authService.js';
import { config } from './env.js';

const DiscordStrategy = pkg.Strategy || pkg.default?.Strategy;

passport.serializeUser((user, done) => {
  done(null, user.idUser);
});

passport.deserializeUser(async (idUser, done) => {
  try {
    const user = await User.findOne({ idUser });
    done(null, user);
  } catch (e) {
    done(e);
  }
});

if (config.google.clientID) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: config.google.clientID,
        clientSecret: config.google.clientSecret,
        callbackURL: `${config.publicApiUrl}/login/oauth2/code/google`,
      },
      async (_at, _rt, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const name = profile.displayName;
          const user = await authService.upsertOAuthUser({
            provider: 'GOOGLE',
            providerId: profile.id,
            email,
            name,
          });
          done(null, user);
        } catch (e) {
          done(e);
        }
      }
    )
  );
}

if (config.github.clientID) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: config.github.clientID,
        clientSecret: config.github.clientSecret,
        callbackURL: `${config.publicApiUrl}/login/oauth2/code/github`,
        scope: ['user:email'],
      },
      async (_at, _rt, profile, done) => {
        try {
          let email = profile.emails?.[0]?.value;
          if (!email && profile.username) {
            email = `${profile.username}@github.oauth`;
          }
          const user = await authService.upsertOAuthUser({
            provider: 'GITHUB',
            providerId: String(profile.id),
            email,
            name: profile.displayName || profile.username,
          });
          done(null, user);
        } catch (e) {
          done(e);
        }
      }
    )
  );
}

if (config.discord.clientID && DiscordStrategy) {
  passport.use(
    new DiscordStrategy(
      {
        clientID: config.discord.clientID,
        clientSecret: config.discord.clientSecret,
        callbackURL: `${config.publicApiUrl}/login/oauth2/code/discord`,
        scope: ['identify', 'email'],
      },
      async (_at, _rt, profile, done) => {
        try {
          let email = profile.email;
          if (!email && profile.username) {
            email = `${profile.username}@discord.oauth`;
          }
          const user = await authService.upsertOAuthUser({
            provider: 'DISCORD',
            providerId: profile.id,
            email,
            name: profile.global_name || profile.username,
          });
          done(null, user);
        } catch (e) {
          done(e);
        }
      }
    )
  );
}

export default passport;
