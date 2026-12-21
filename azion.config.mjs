// azion deploy --local. Não há segredo aqui: o token vem do navegador em cada chamada.
export default {
  build: {
    preset: 'javascript',
    entry: 'index.mjs',
    bundler: 'esbuild'
  },
  functions: [
    {
      name: 'good-bots-sync',
      path: './functions/index.js', // relativo a .edge/
      runtime: 'azion_js',
      executionEnvironment: 'application',
      active: true
    }
  ],
  applications: [
    {
      name: 'good-bots-sync',
      active: true,
      functionsEnabled: true,
      rules: {
        request: [
          {
            // O app recebe um token: nada pode ser servido em HTTP puro.
            name: 'Redirect HTTP to HTTPS',
            description: 'Redireciona HTTP para HTTPS',
            active: true,
            criteria: [
              [
                {
                  variable: '${uri}',
                  conditional: 'if',
                  operator: 'starts_with',
                  argument: '/'
                }
              ]
            ],
            behaviors: [{ type: 'redirect_http_to_https' }]
          },
          {
            name: 'Run good-bots-sync',
            description: 'Executa a Function em todas as rotas ',
            active: true,
            criteria: [
              [
                {
                  variable: '${uri}',
                  conditional: 'if',
                  operator: 'matches',
                  argument: '^/'
                }
              ]
            ],
            behaviors: [
              {
                type: 'run_function',
                attributes: { value: 'good-bots-sync' }
              }
            ]
          }
        ]
      },
      functionsInstances: [
        {
          name: 'good-bots-sync',
          ref: 'good-bots-sync',
          args: {}
        }
      ]
    }
  ],
  workloads: [
    {
      name: 'good-bots-sync',
      active: true,
      infrastructure: 1,
      deployments: [
        {
          name: 'good-bots-sync',
          current: true,
          active: true,
          strategy: {
            type: 'default',
            attributes: { application: 'good-bots-sync' }
          }
        }
      ]
    }
  ]
}
