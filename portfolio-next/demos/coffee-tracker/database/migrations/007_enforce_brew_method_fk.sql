ALTER TABLE tblBrew
    MODIFY COLUMN methodId INT NOT NULL,
    ADD CONSTRAINT fk_brew_method
    FOREIGN KEY (methodId) REFERENCES tblMethod(methodId)
    ON DELETE RESTRICT;