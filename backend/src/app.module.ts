import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';
import { OpportunitiesModule } from './opportunities/opportunities.module';
import { PlaybookModule } from './playbook/playbook.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
    AuthModule,
    PlaybookModule,
    OpportunitiesModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
