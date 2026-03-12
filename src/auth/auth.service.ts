import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';
import { TokenResponseDto } from './dto/token-response.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

// Usuário fixo para demonstração — em produção, buscar do banco de dados com bcrypt
const DEMO_USER = {
  id: '1',
  username: 'admin',
  password: 'secret123', // Em produção: usar bcrypt.hash() e armazenar hash no BD
};

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async login(dto: LoginDto): Promise<TokenResponseDto> {
    // Em desenvolvimento: comparação simples.
    // Em produção: usar bcrypt.compare(dto.password, hashedPassword)
    const isValid =
      dto.username === DEMO_USER.username && dto.password === DEMO_USER.password;

    if (!isValid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const payload: JwtPayload = {
      sub: DEMO_USER.id,
      username: DEMO_USER.username,
    };

    return {
      accessToken: this.jwtService.sign(payload),
    };
  }
}
