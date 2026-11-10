import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { userRepository } from '../repositories/user.repository';
import { AppError } from '../utils/errors';

export interface JwtUserPayload {
  sub: string;
  email: string;
  name: string;
  role: Role;
  professorId: string | null;
}

export class AuthService {
  async login(email: string, password: string) {
    const user = await userRepository.findByEmail(email);

    if (!user || !user.isActive) {
      throw new AppError('Credenciais inválidas ou usuário inativo.', 401, 'UNAUTHORIZED');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError('Credenciais inválidas ou usuário inativo.', 401, 'UNAUTHORIZED');
    }

    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      professorId: user.professorProfile?.id ?? null,
    };

    const token = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        professorId: user.professorProfile?.id ?? null,
      },
    };
  }

  async getMe(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user || !user.isActive) {
      throw new AppError('Usuário não encontrado ou inativo.', 404, 'USER_NOT_FOUND');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      professorId: user.professorProfile?.id ?? null,
    };
  }
}

export const authService = new AuthService();

