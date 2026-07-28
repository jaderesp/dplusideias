import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { HealthResponseDto } from './dto/swagger-response.dto';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Verificar disponibilidade da aplicação' })
  @ApiOkResponse({ type: HealthResponseDto })
  getHealth() {
    return { status: 'ok' };
  }
}
