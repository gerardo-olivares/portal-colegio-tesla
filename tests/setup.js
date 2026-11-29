/* Variables de entorno para las pruebas (se cargan antes de cada archivo) */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'clave_de_prueba_solo_para_tests_1234567890_abcdef';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/colegio_tesla_test';
process.env.CLIMA_SIMULADO = 'false';
process.env.LIMITE_LOGIN ||= '1000';
process.env.LIMITE_SOLICITUDES ||= '1000';
