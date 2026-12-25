import { updateAccounts, toAccountNameAndId } from "./util";

test('updateAccounts works', () => {
  const expected = [{
    "accountName": "Dev",
    "accountId": "111111111111"
  }, {
    "accountName": "Prod",
    "accountId": "222222222222"
  }]

  const previous = [{
    "accountName": "Development",
    "accountId": "111111111111"
  }, {
    "accountName": "Prod",
    "accountId": "222222222222"
  }]
  const current = [{
    "accountName": "Dev",
    "accountId": "111111111111"
  }]
  const actual = updateAccounts(previous, current)

  expect(actual).toEqual(expected);
})

test('toAccountNameAndId works', () => {
  const expected = {
    accountName: 'Dev',
    accountId: '123456789012',
  }

  const element = document.createElement('div');
  element.innerHTML = `
<button class="" data-testid="account-list-cell" aria-expanded="false">
  <svg></svg>
  <span>
    <svg>
      <title>AWS Default Icon</title>
      <path></path><path></path><path></path>
    </svg>
  </span>
  <div>
    <div>
      <strong>Dev</strong>
    </div>
    <div>
      <div>123456789012  |  test@example.com</div>
    </div>
  </div>
</button>`;
  const actual = toAccountNameAndId(element.querySelector<HTMLButtonElement>('button') as HTMLButtonElement);

  expect(actual).toEqual(expected);
});

test('toAccountNameAndId works with Cloudscape table row in AWS access portal', () => {
  const expected = {
    accountName: 'Dev',
    accountId: '123456789012',
  }

  const table = document.createElement('table');
  table.innerHTML = `
<tbody>
  <tr>
    <th scope="row">
      <div data-testid="account-list-cell" role="button" tabindex="0">
        <div>Dev</div>
      </div>
    </th>
    <td>
      <a data-testid="account-federation-link" href="#/console?account_id=123456789012&referrer=accessPortal">123456789012</a>
    </td>
    <td>test@example.com</td>
  </tr>
</tbody>`;
  const cell = table.querySelector<HTMLElement>('[data-testid="account-list-cell"]') as HTMLElement;
  const actual = toAccountNameAndId(cell);

  expect(actual).toEqual(expected);
});
