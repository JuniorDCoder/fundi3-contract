import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair } from "@solana/web3.js";
import { assert } from "chai";
import type { Fundi3Certificates } from "../target/types/fundi3_certificates";

describe("fundi3_certificates", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Fundi3Certificates as Program<Fundi3Certificates>;
  const authority = provider.wallet as anchor.Wallet;

  const [registryPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("registry")],
    program.programId,
  );

  it("initializes the registry", async () => {
    await program.methods
      .initializeRegistry()
      .accounts({
        registry: registryPda,
        authority: authority.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    const registry = await program.account.registry.fetch(registryPda);
    assert.equal(registry.authority.toBase58(), authority.publicKey.toBase58());
    assert.equal(registry.certificateCount.toNumber(), 0);
  });

  it("records a certificate for a student", async () => {
    const student = Keypair.generate().publicKey;
    const courseId = "blockchain-101";
    const metadataUri = "https://fundi3.xyz/certificates/blockchain-101.json";

    const [certificatePda] = PublicKey.findProgramAddressSync(
      [Buffer.from("certificate"), student.toBuffer(), Buffer.from(courseId)],
      program.programId,
    );

    await program.methods
      .recordCertificate(courseId, metadataUri)
      .accounts({
        registry: registryPda,
        certificate: certificatePda,
        student,
        authority: authority.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    const certificate = await program.account.certificate.fetch(certificatePda);
    assert.equal(certificate.student.toBase58(), student.toBase58());
    assert.equal(certificate.courseId, courseId);
    assert.equal(certificate.metadataUri, metadataUri);
    assert.isAbove(certificate.issuedAt.toNumber(), 0);

    const registry = await program.account.registry.fetch(registryPda);
    assert.equal(registry.certificateCount.toNumber(), 1);
  });
});
