use anchor_lang::prelude::*;

declare_id!("AsuQPnJ7chUgFnnqQrZ4vrf1mC48NoXzPJUDV82Pm8XP");

/// Scaffold for Fundi3's on-chain certificate registry.
///
/// This is a minimal, working starting point — not the final Metaplex
/// compressed-NFT minting flow described in CLAUDE.md. It demonstrates the
/// account/PDA shape a "certificate" record will need (student, course,
/// completion time, metadata URI) so the real minting logic has somewhere
/// to plug in later.
#[program]
pub mod fundi3_certificates {
    use super::*;

    /// Creates the global registry, owned by whoever calls this first.
    pub fn initialize_registry(ctx: Context<InitializeRegistry>) -> Result<()> {
        let registry = &mut ctx.accounts.registry;
        registry.authority = ctx.accounts.authority.key();
        registry.certificate_count = 0;
        registry.bump = ctx.bumps.registry;
        Ok(())
    }

    /// Records that `student` completed `course_id`. Only the registry
    /// authority (Fundi3's backend signer) may record certificates.
    pub fn record_certificate(
        ctx: Context<RecordCertificate>,
        course_id: String,
        metadata_uri: String,
    ) -> Result<()> {
        require!(course_id.len() <= MAX_COURSE_ID_LEN, CertificateError::CourseIdTooLong);
        require!(metadata_uri.len() <= MAX_METADATA_URI_LEN, CertificateError::MetadataUriTooLong);

        let registry = &mut ctx.accounts.registry;
        require_keys_eq!(registry.authority, ctx.accounts.authority.key(), CertificateError::Unauthorized);

        let certificate = &mut ctx.accounts.certificate;
        certificate.student = ctx.accounts.student.key();
        certificate.course_id = course_id;
        certificate.metadata_uri = metadata_uri;
        certificate.issued_at = Clock::get()?.unix_timestamp;
        certificate.bump = ctx.bumps.certificate;

        registry.certificate_count = registry.certificate_count.saturating_add(1);
        Ok(())
    }
}

pub const MAX_COURSE_ID_LEN: usize = 64;
pub const MAX_METADATA_URI_LEN: usize = 200;

#[derive(Accounts)]
pub struct InitializeRegistry<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Registry::INIT_SPACE,
        seeds = [b"registry"],
        bump,
    )]
    pub registry: Account<'info, Registry>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(course_id: String)]
pub struct RecordCertificate<'info> {
    #[account(mut, seeds = [b"registry"], bump = registry.bump)]
    pub registry: Account<'info, Registry>,

    #[account(
        init,
        payer = authority,
        space = 8 + Certificate::INIT_SPACE,
        seeds = [b"certificate", student.key().as_ref(), course_id.as_bytes()],
        bump,
    )]
    pub certificate: Account<'info, Certificate>,

    /// CHECK: the learner the certificate is issued to — recorded but does not sign.
    pub student: UncheckedAccount<'info>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Registry {
    pub authority: Pubkey,
    pub certificate_count: u64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Certificate {
    pub student: Pubkey,
    #[max_len(MAX_COURSE_ID_LEN)]
    pub course_id: String,
    #[max_len(MAX_METADATA_URI_LEN)]
    pub metadata_uri: String,
    pub issued_at: i64,
    pub bump: u8,
}

#[error_code]
pub enum CertificateError {
    #[msg("Course id is too long.")]
    CourseIdTooLong,
    #[msg("Metadata URI is too long.")]
    MetadataUriTooLong,
    #[msg("Only the registry authority can record certificates.")]
    Unauthorized,
}
