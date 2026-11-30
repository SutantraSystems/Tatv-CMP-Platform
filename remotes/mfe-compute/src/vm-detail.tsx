/** What only virtual machines add to the resource detail page: Connect, and the disks tab. */
import { Alert, Button, Card, CardBody, Content, Divider, Label, Modal, ModalBody, ModalFooter, ModalHeader } from '@patternfly/react-core';
import { TerminalIcon } from '@patternfly/react-icons';
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';
import type { Resource } from '@tatv/api-clients';
import { CopyValue } from '@tatv/design-system';
import type { DetailTab } from '@tatv/resource-ui';
import { useState } from 'react';

/** Connect: SSH or Remote Desktop instructions. */
export function VmConnect({ resource: r, live }: { resource: Resource; live: boolean }) {
  const [connect, setConnect] = useState(false);
  const login = String(r.spec.image).startsWith('windows') ? 'Administrator' : String(r.spec.image).startsWith('ubuntu') ? 'ubuntu' : 'cloud-user';
  return (
    <>
      <Button variant="primary" icon={<TerminalIcon />} isDisabled={!live} onClick={() => setConnect(true)}>
        Connect
      </Button>
      <Modal isOpen={connect} onClose={() => setConnect(false)} variant="small" aria-labelledby="connect-title">
        <ModalHeader title={`Connect to ${r.name}`} labelId="connect-title" />
        <ModalBody>
          {String(r.spec.image).startsWith('windows') ? (
            <>
              <p>Connect with Remote Desktop to:</p>
              <CopyValue value={r.addresses?.public ?? r.addresses?.private ?? ''} label="address" />
              <p className="para-gap">
                Sign in as <code>{login}</code>. Retrieve the password from the platform secrets store; it is shown once.
              </p>
            </>
          ) : (
            <>
              <p>Connect with SSH using the key pair chosen at creation:</p>
              <CopyValue value={`ssh ${login}@${r.addresses?.public ?? r.addresses?.private ?? ''}`} label="SSH command" />
            </>
          )}
          {!r.addresses?.public && <Alert variant="info" isInline isPlain className="para-gap" title="This VM has no public IP; connect from inside your VPC or over the site-to-site VPN." />}
          <Divider className="para-gap" />
          <p className="para-gap muted">A browser console that runs through the portal, with no public IP needed, is coming soon.</p>
        </ModalBody>
        <ModalFooter>
          <Button variant="primary" onClick={() => setConnect(false)}>
            Done
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}

export const vmDisksTab: DetailTab = {
  key: 'storage',
  title: 'Storage and disks',
  render: (r) => (
    <Card>
      <Table aria-label="Disks" variant="compact">
        <Thead>
          <Tr>
            <Th>Disk</Th>
            <Th>Size</Th>
            <Th>Type</Th>
            <Th>Backups</Th>
            <Th>Encryption</Th>
          </Tr>
        </Thead>
        <Tbody>
          <Tr>
            <Td dataLabel="Disk">
              {r.name}-boot <Label isCompact>Boot</Label>
            </Td>
            <Td dataLabel="Size">{String(r.spec.volumeGb)} GB</Td>
            <Td dataLabel="Type">{String(r.spec.volumeType)}</Td>
            <Td dataLabel="Backups">{r.spec.backupPolicy === 'none' ? 'None' : r.spec.backupPolicy === 'daily-7' ? 'Daily, keep 7 days' : 'Daily, keep 30 days (immutable)'}</Td>
            <Td dataLabel="Encryption">{r.spec.volumeType === 'encrypted' ? 'Customer-managed key' : 'Platform key'}</Td>
          </Tr>
        </Tbody>
      </Table>
      <CardBody>
        <Content component="small" className="muted">
          Attach more disks by creating a block volume in the same region.
        </Content>
      </CardBody>
    </Card>
  ),
};
