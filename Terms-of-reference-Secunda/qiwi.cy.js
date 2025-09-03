describe('Qiwi Payout API v1', () => {
  const token = Cypress.env('QIWI_TOKEN')
  const accountId = Cypress.env('ACCOUNT_ID')
  const targetAccount = Cypress.env('TARGET_ACCOUNT')

  // Для создания и подтверждения выплаты
  let paymentId

  // общий объект заголовков
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
    'Content-Type': 'application/json'
  }

  it('1) Service availability: GET /payments', () => {
    cy.request({
      method: 'GET',
      url: '/payments',
      qs: { rows: 1, page: 1 },    // берём 1 платёж
      headers: authHeaders,
      failOnStatusCode: false      // чтобы сами проверяли статус
    }).then((res) => {
      expect(res.status).to.equal(200)
      // проверяем базовую структуру ответа
      expect(res.body).to.have.property('payments').and.to.be.an('array')
      expect(res.body).to.have.property('page').and.to.be.a('number')
      expect(res.body).to.have.property('rows').and.to.be.a('number')
      expect(res.body).to.have.property('total').and.to.be.a('number')
    })
  })

  it('2) Request balance: GET /accounts/{accountId}/balance, balance > 0', () => {
    cy.request({
      method: 'GET',
      url: `/accounts/${accountId}/balance`,
      headers: authHeaders
    }).then((res) => {
      expect(res.status).to.equal(200)
      // структура по документации
      expect(res.body).to.have.property('accountId', accountId)
      expect(res.body).to.have.property('balance')
      expect(res.body.balance).to.have.property('amount').and.to.be.a('number')
      expect(res.body.balance.amount).to.be.greaterThan(0)
      expect(res.body.balance).to.have.property('currency', 'RUB')
    })
  })

  it('3) Create payment of 1 RUB', () => {
    paymentId = `test_${Date.now()}`

    const body = {
      id: paymentId,
      sum: {
        amount: 1,
        currency: 'RUB'
      },
      paymentMethod: {
        type: 'Account',
        accountId: accountId
      },
      fields: {
        account: targetAccount
      }
    }

    cy.request({
      method: 'POST',
      url: '/payments',
      headers: authHeaders,
      body: body
    }).then((res) => {
      expect(res.status).to.equal(200)
      // ответ по доке: status может быть PENDING или PROCESSING
      expect(res.body).to.have.property('id', paymentId)
      expect(res.body).to.have.property('status').and.to.be.oneOf(['PENDING', 'PROCESSING'])
    })
  })

  it('4) Execute payment: POST /payments/{paymentId}/process', () => {
    // paymentId задаётся в предыдущем тесте
    expect(paymentId, 'paymentId должен быть задан в тесте создания').to.be.a('string')

    cy.request({
      method: 'POST',
      url: `/payments/${paymentId}/process`,
      headers: authHeaders
    }).then((res) => {
      expect(res.status).to.equal(200)
      // по доке статус станет SUCCESS
      expect(res.body).to.have.property('id', paymentId)
      expect(res.body).to.have.property('status', 'SUCCESS')
    })
  })

})
